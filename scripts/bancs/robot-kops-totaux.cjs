// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT DIT CE QUI EST LU SUR KOPS ET V-TOOLS (18 déc., ext. 5.700, `kopsrequetes` `kopsmessages`)
//
//  Julien, 18 déc. : « je n'ai pas le logo de l'extension, même le robot qui me dit qu'il capte les informations […] je
//  veux qu'on puisse voir que c'est vraiment en train de capter les données ». Le VRAI fond (background.js en vm, pont
//  `_pont-panneau.cjs`) range des achats, des comptes et des conversations INVENTÉS (dépôt public) ; ses totaux
//  (`tiersDireTotaux`, ce que l'écriture a vraiment fait) partent vers le VRAI vrm-capte.js d'une fausse page kops.gg /
//  v-tools.com, qui doit dire « Lu dans Kops : 2 comptes · 3 conversations · 3 achats », puis « C'est dans VRM ».
//   T1  Kops : la phrase des totaux, attribut `data-totaux` = 2/3/3 ; nouvelles conversations dites ;
//   T2  V-Tools : la même, « Lu dans V-Tools : … » ; (21 déc., 5.753) Souk aussi, « Lu dans Souk : … » ;
//   T3  « pas su » (lecture ratée) ⇒ « — », jamais 0 ;
//   T4  aucune navigation, aucun clic : l'adresse de la page ne change pas pendant tout le banc.
//  Images : 390 (tactile) et 1512.  `--sortie=<dossier>`.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'robot-kops-totaux');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const OWNER = '00000000-0000-4000-8000-0000000000b7';
const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', coche: !!q('[data-dit] .ok'), totaux: q('[data-coin]').getAttribute('data-totaux') || '', href: location.href };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };
// La fausse page « Achats » d'un outil (inventée : aucune vraie donnée, aucun pseudo réel).
const PAGE = (nom) => `<div style="font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#e8e8ea;background:#111114;min-height:820px;padding:24px">
  <div style="display:flex;gap:10px;align-items:center;margin-bottom:18px"><b style="font-size:20px">${nom}</b><span style="opacity:.6">Achats</span></div>
  <div style="display:flex;gap:8px;margin-bottom:16px">${['Toutes', 'Préparation', 'En livraison', 'À retirer', 'À valider', 'Terminées', 'Litige', 'Annulées'].map((t, i) => `<span style="padding:6px 12px;border-radius:16px;background:${i ? '#1d1d22' : '#2f2f36'}">${t}</span>`).join('')}</div>
  <table style="width:100%;border-collapse:collapse">${[['Article banc A', 'achat_lea', 'Mondial Relay', 'Étiquette prête'], ['Article banc B', 'achat_lea', 'Colissimo', 'En livraison'], ['Article banc C', 'achat_max', 'Relais Colis', 'Terminé']]
    .map((r) => `<tr style="border-bottom:1px solid #26262b">${r.map((c) => `<td style="padding:12px 8px">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

async function passe(nav, { code, hote, url, nom, largeur, hauteur, mobile, rate = false }) {
  const m = await P.monde({ url, store: { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, expires_at: Date.now() + 3600e3 }, vrmCapteAllume: { vinted: Date.now() } }, lignes: {} });
  m.f.ctx.tiersBattement = async () => ({ lis: true });
  m.f.ctx.tiersJeLis = async () => true;
  m.f.ctx.chrome.permissions = Object.assign({}, m.f.ctx.chrome.permissions, { contains: async () => true });
  m.f.ctx.chrome.scripting = Object.assign({}, m.f.ctx.chrome.scripting, { registerContentScripts: async () => {}, getRegisteredContentScripts: async () => [], unregisterContentScripts: async () => {} });   // le droit donné (tiersSait)
  const t = await P.ouvrir(nav, m, { largeur, hauteur, mobile, robot: true, corps: PAGE(nom), url });
  try {
    await t.pg.waitForTimeout(1200); await attendre(t.pg, (x) => !x.parle, 9000);
    const avant = await t.pg.evaluate(() => location.href);
    const q = m.f.ctx.tiersPaquet({ achats: [
      { tx: '6200001', items: ['62001'], compte: 'achat_lea', compteId: '7201', prixC: 1500 },
      { tx: '6200002', items: ['62002'], compte: 'achat_lea', compteId: '7201', prixC: 900 },
      { tx: '6200003', items: ['62003'], compte: 'achat_max', compteId: '7202', prixC: 2000 }] });
    await m.f.ctx.tiersRangerAchats(code, q);
    const sender = { id: m.f.ctx.chrome.runtime.id, tab: { id: 77, url }, frameId: 0, url };
    const conv = (i, c) => ({ id: String(7400000000 + i), compte: c, autre: 'vendeur_banc_' + i, texte: 'Message banc ' + i, nonLu: i === 1, maj: new Date(Date.now() - i * 3600e3).toISOString() });
    const r = await m.f.ctx.tiersRecevoirDiscussions({ discussions: [conv(1, 'achat_lea'), conv(2, 'achat_lea'), conv(3, 'achat_max')] }, sender);
    let totaux = await m.f.ctx.tiersDireTotaux(code, 77, rate ? 'lecture' : '', r && r.nouvelles);
    await t.pg.evaluate((x) => { for (const f of window.__ecoutesMsg || []) { try { f({ from: 'vrm-bilan-fond', action: 'totaux', source: x.code, totaux: x.totaux }, { id: 'ext-banc' }, () => {}); } catch (_) {} } }, { code, totaux });
    // 26 déc. (<robot-parle-vrai>) : les totaux (« Lu dans Kops : 2 comptes · 3 conversations · 3 achats ») sont posés, plus dits.
    const attendu = rate ? '' : '2/3/3';
    let vu = null; const fin = Date.now() + 6000; const dits = [];
    while (Date.now() < fin) { const e = await t.pg.evaluate(LIRE).catch(() => null); if (e && e.totaux) vu = e.totaux; if (e && e.parle && e.dit && !dits.includes(e.dit)) dits.push(e.dit); await t.pg.waitForTimeout(80); }
    // (29 déc., lot kops-achats — Julien : « le chatbot fait que parler », « juste le petit logo ») sur la page de l'OUTIL le robot ne se
    //  monte plus : les totaux ne s'y posent plus (ils restent dans le panneau et dans VRM ; le seul signe est le logo, banc kops-logo).
    void attendu;
    dit(!vu && !dits.length, `${nom} ${largeur} : le robot ne se montre pas sur la page de l'outil (rien posé, rien dit)`, [vu, JSON.stringify(totaux), JSON.stringify(dits)]);
    dit(!dits.some((x) => /Lu dans|conversations/.test(x)), `${nom} ${largeur} : des totaux ne sont pas une nouvelle ⇒ rien de dit`, JSON.stringify(dits));
    await photo(t.pg, `${code}-${largeur}-${rate ? 'passu' : 'totaux'}`);
    const apres = await t.pg.evaluate(() => location.href);
    dit(apres === avant && !(m.f.j.ongletsCrees || []).length && !(m.f.j.navigations || []).length, `${nom} ${largeur} : aucune navigation ni onglet ouvert`, [avant, apres]);
    dit(t.erreurs.length === 0, `${nom} ${largeur} : aucune erreur de page`, t.erreurs.join(' | '));
  } finally { await t.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) {
      await passe(nav, { code: 't3', url: 'https://kops.gg/purchases', nom: 'Kops', largeur, hauteur, mobile });
      await passe(nav, { code: 't2', url: 'https://v-tools.com/mes-commandes', nom: 'V-Tools', largeur, hauteur, mobile });   // 5.753 : son nom écrit juste
      await passe(nav, { code: 't4', url: 'https://souk.to/app/transactions', nom: 'Souk', largeur, hauteur, mobile });   // 5.753 (`soukcapte`)
    }
    await passe(nav, { code: 't3', url: 'https://kops.gg/purchases', nom: 'Kops', largeur: 1512, hauteur: 900, mobile: false, rate: true });
    // T5 la carte « Lire Kops dans VRM ? » (tiers.html, fenêtre de l'icône) : « Autoriser » appelle chrome.permissions.request.
    for (const [outil, scheme] of [['kops', 'dark'], ['vtools', 'light'], ['souk', 'dark']]) {
      const ctx = await nav.newContext({ viewport: { width: 380, height: 560 }, colorScheme: scheme });
      const pg = await ctx.newPage();
      await pg.addInitScript(() => { window.__demandes = []; window.chrome = { runtime: { id: 'ext-banc', lastError: null, getURL: (x) => x, sendMessage: (m, cb) => { if (cb) cb({ ok: true }); } },
        permissions: { request: (o, cb) => { window.__demandes.push(o); const p = Promise.resolve(true); if (cb) cb(true); return p; }, contains: (o, cb) => { if (cb) cb(false); return Promise.resolve(false); } }, i18n: { getUILanguage: () => 'fr' } }; });
      await pg.goto('file://' + path.join(P.EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), 'tiers.html') + '?outil=' + outil);
      await pg.waitForTimeout(400);
      const titre = await pg.evaluate(() => (document.getElementById('titre') || {}).textContent || '');
      dit(/Kops|V-?tools|Souk/i.test(titre), `T5 carte ${outil} : un titre qui nomme l’outil`, titre);
      await photo(pg, `carte-${outil}-${scheme}`);
      await pg.click('#autoriser'); await pg.waitForTimeout(300);
      const d = await pg.evaluate(() => window.__demandes);
      dit(Array.isArray(d) && d.length === 1 && (d[0].origins || []).length > 0, `T5 carte ${outil} : « Autoriser » demande le droit (dans SON geste)`, JSON.stringify(d));
      await photo(pg, `carte-${outil}-${scheme}-ok`);
      await ctx.close();
    }
    // T6 (21 déc., 5.753 `tiersoffre`) hors de l'offre 20 € : la carte de Souk — et de Kops (Tout VRM seul, grille du 21 déc.) —
    // dit l'offre, ouvre les offres de VRM, ne demande AUCUN droit.
    for (const [outilH, nomH] of [['souk', 'Souk'], ['kops', 'Kops']]) {
      const ctx = await nav.newContext({ viewport: { width: 380, height: 560 }, colorScheme: 'dark' });
      const pg = await ctx.newPage();
      await pg.addInitScript(() => { window.__demandes = []; window.__onglets = []; window.chrome = { runtime: { id: 'ext-banc', lastError: null, getURL: (x) => x, sendMessage: (m, cb) => { if (cb) cb({ ok: true }); } },
        tabs: { create: (o) => { window.__onglets.push(o); } },
        permissions: { request: (o, cb) => { window.__demandes.push(o); if (cb) cb(true); return Promise.resolve(true); }, contains: (o, cb) => { if (cb) cb(false); return Promise.resolve(false); } }, i18n: { getUILanguage: () => 'fr' } }; });
      await pg.goto('file://' + path.join(P.EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), 'tiers.html') + '?outil=' + outilH + '&offre=non');
      await pg.waitForTimeout(400);
      const x = await pg.evaluate(() => ({ titre: (document.getElementById('titre') || {}).textContent || '', texte: (document.getElementById('texte') || {}).textContent || '', offre: document.body.getAttribute('data-tiers-offre') }));
      dit(x.offre === 'non' && x.titre.includes(nomH) && /20/.test(x.texte), `T6 carte ${nomH} hors offre : elle dit l’offre à 20 €`, JSON.stringify(x));
      await photo(pg, `carte-${outilH}-hors-offre`);
      await pg.click('#autoriser'); await pg.waitForTimeout(300);
      const y = await pg.evaluate(() => ({ d: window.__demandes, o: window.__onglets }));
      dit(y.d.length === 0 && y.o.length === 1 && /vrm\.center\/\?tab=settings&section=abonnement/.test(y.o[0].url), `T6 carte ${nomH} hors offre : aucun droit demandé, les offres de VRM ouvertes`, JSON.stringify(y));
      await ctx.close();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-kops-totaux : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
