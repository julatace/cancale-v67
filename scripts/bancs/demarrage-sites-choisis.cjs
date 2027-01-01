require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE DÉMARRAGE NE PARLE QUE DES SITES CHOISIS (30 déc., Julien : « j'appuie sur email et ça me propose un
//  pop-up pour voir comment vendre sur eBay, alors que j'ai pas sélectionné eBay »).
//  Un compte NEUF (créé à l'instant), base INVENTÉE (_ux-harnais : rien ne sort de la machine), qui coche VINTED SEUL :
//   S  « Tu vends où ? » : Vinted seul coché, « Continuer » ;
//   X  la page de l'extension : aucune rangée, aucun texte eBay / Leboncoin / Vestiaire (avant : « Sans l'extension,
//      déjà · eBay · Par la connexion officielle d'eBay », qui ouvrait « Vendre sur eBay ») ; chaque rangée touchée
//      est notée (ce qui s'ouvre), aucune n'ouvre un écran eBay ;
//   P  Premiers pas : chaque rangée est touchée, ce qui s'ouvre est noté ; aucun site pas choisi n'est nommé ;
//   E  « Adresse e-mail » (Premiers pas) ouvre le TUTO de la boîte (`[data-relier-ma-boite]`), rien d'autre (aucune
//      feuille, aucun écran eBay) ;
//   C  contrôle : Vinted + eBay cochés ⇒ la rangée eBay est là (la règle ne tait pas tout).
//  Partout après le choix : aucun écran `plat_ebay` / `espace_ebay` ouvert, aucun texte « eBay », « Leboncoin »,
//  « Vestiaire » dans une feuille ou une page du démarrage, aucune erreur JS.
//  `BANC_DIST` (le build jugé ; origin/main ⇒ rouge sur X), `SHOTS=<dossier>` (les captures à REGARDER, §6.2),
//  `VUES=390:clair,1512:sombre`. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
// `BANC_VITE=<port>` : juger un serveur `vite` déjà lancé sur ce port (quand la machine n'a pas la mémoire d'un build).
const PORT = Number(process.env.BANC_VITE) || Number(process.env.BANC_PORT) || (6390 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390:clair,390:sombre,1512:clair,1512:sombre').map((v) => { const [w, t] = v.split(':'); return { W: Number(w), sombre: t === 'sombre' }; });
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const essaie = async (q, f) => { try { await f(); } catch (e) { dit(false, q, 'a levé : ' + String(e && e.message || e).slice(0, 300)); } };
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const capture = (pg, nom) => (SHOTS ? pg.screenshot({ path: path.join(SHOTS, `demarrage-sites-${nom}.png`) }).catch(() => {}) : null);
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const NEUF_LOCAL = { vrm_bienvenue_vue: 'null', vrm_visite_vue: 'null' };
const MAIN_NEUF = () => { const m = H.MAIN({}); delete m.data.vrm_bienvenue_vue; delete m.data.vrm_visite_vue; return m; };
const API = (u) => (/mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: false, acces: true, lecture: true, etat: 'essai', jours: 7 } }
  : /mode=proprietaire/.test(u) ? { body: { ok: true, proprietaire: false } }
  : /email-rattacher/.test(u) ? { body: { ok: true, pret: true, adresse: 'k7p2m9x4q8w3e6r5t2y7u9a3@recu-banc.test', actif: true, creeLe: new Date().toISOString(), dernier: null, essai: null, code: null } } : null);
const SITES_AUTRES = /\b(eBay|Leboncoin|Vestiaire)\b/;
const ECRANS_AUTRES = /[?&]tab=(?:plat_ebay|espace_ebay|ebay|plat_leboncoin|espace_leboncoin|leboncoin|plat_vestiaire|espace_vestiaire)\b/;

// Ce que la personne voit : les feuilles ouvertes, le texte de la page, l'écran.
const VU = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const feuilles = [...document.querySelectorAll('[role="dialog"], dialog[open], [aria-modal="true"]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 220));
  const parcours = document.querySelector('[data-parcours-nouveau]');
  return { url: location.search, feuilles, parcours: parcours ? parcours.innerText.replace(/\s+/g, ' ') : '', etape: parcours ? parcours.getAttribute('data-pn-etape') || '' : '',
    corps: document.body.innerText.replace(/\s+/g, ' '), relier: !!document.querySelector('[data-relier-ma-boite]') };
});
const autres = (t) => { const m = String(t || '').match(new RegExp(SITES_AUTRES.source, 'g')); return m ? [...new Set(m)] : []; };

async function parcours(nav, { W, sombre, sites }) {
  const tel = W < 600, vue = `${W}-${sombre ? 'sombre' : 'clair'}`, T = `[${sites.join('+')} ${vue}]`;
  const base = { lignes: [MAIN_NEUF()], comptes: [], panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre, base, tab: 'journee', creeLe: new Date().toISOString(), local: NEUF_LOCAL, ua: tel ? UA_IPHONE : UA_CHROME, api: API });
  const { pg } = o;
  const urls = []; pg.on('framenavigated', (f) => { if (f === pg.mainFrame()) urls.push(f.url()); });
  const vusApres = [];   // tout ce qu'on a vu APRÈS le choix des sites
  const noter = async (quoi) => { await pg.waitForTimeout(1200); const v = await VU(pg); vusApres.push({ quoi, ...v }); console.log(`     · ${quoi} ⇒ ${v.etape ? 'démarrage/' + v.etape : v.url}${v.feuilles.length ? ' · feuille : ' + v.feuilles[0].slice(0, 90) : ''}`); return v; };
  await essaie(`${T} S le choix`, async () => {
    const accueil = await pg.waitForSelector('[data-pps-choisir]', { timeout: 40000 }).then(() => true).catch(() => false);
    if (accueil) await pg.click('[data-pps-choisir]');
    const pl = await pg.waitForSelector('[data-pn-site="vinted"]', { timeout: 15000 }).then(() => true).catch(() => false);
    dit(pl, `${T} S « Tu vends où ? » s'ouvre pour un compte neuf`);
    if (!pl) { await capture(pg, `${vue}-RATE`); return; }
    await pg.waitForTimeout(1500);   // la case Vinted se pose d'elle-même à l'ouverture : on lit après
    const coche = (s) => pg.$eval(`[data-pn-site="${s}"] [data-dm-coche]`, (e) => e.getAttribute('data-dm-coche') === '1').catch(() => null);
    for (const s of ['vinted', 'ebay', 'leboncoin', 'vestiaire']) {
      const c = await coche(s); if (c === null) continue;
      if (c !== sites.includes(s)) { await pg.click(`[data-pn-site="${s}"]`); await pg.waitForTimeout(250); }
    }
    const cochees = [];
    for (const s of ['vinted', 'ebay', 'leboncoin', 'vestiaire']) if (await coche(s)) cochees.push(s);
    dit(cochees.join() === sites.join(), `${T} S cochés : ${cochees.join(', ')}`, cochees);
    await capture(pg, `${vue}-${sites.join('+')}-1-sites`);
    await pg.click('[data-pn-plein]');
    await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="extension"]', { timeout: 10000 }).catch(() => {});
  });
  await essaie(`${T} X l'extension`, async () => {
    const v = await noter('après « Continuer »');
    dit(v.etape === 'extension', `${T} X « Continuer » ⇒ la page de l'extension`, v.etape);
    if (v.etape !== 'extension') { await capture(pg, `${vue}-${sites.join('+')}-2-RATE`); return; }   // rien à juger : jamais un vert sur une page pas atteinte
    const sans = await pg.$$eval('[data-dm-sans]', (l) => l.map((e) => e.getAttribute('data-dm-sans'))).catch(() => []);
    await pg.$eval('[data-dm-sans-ext], [data-dm-ext-besoin]', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
    await capture(pg, `${vue}-${sites.join('+')}-2-extension`);
    if (sites.includes('ebay')) dit(sans.includes('ebay'), `${T} C eBay coché ⇒ « Sans l'extension, déjà · eBay » reste proposé`, sans);
    else {
      dit(!sans.includes('ebay'), `${T} X Vinted seul : aucune rangée eBay sur la page de l'extension`, sans);
      dit(!autres(v.parcours).length, `${T} X Vinted seul : la page ne nomme aucun autre site`, autres(v.parcours));
    }
    // Chaque rangée qui se touche sur cette page : ce qu'elle ouvre (puis retour à la page).
    const rangs = await pg.$$eval('[data-parcours-nouveau] [data-dm-sans], [data-parcours-nouveau] [data-dm-ext-details]', (l) => l.map((e) => (e.hasAttribute('data-dm-sans') ? `[data-dm-sans="${e.getAttribute('data-dm-sans')}"]` : '[data-dm-ext-details]')));
    dit(true, `${T} X rangées à toucher : ${rangs.join(' ') || '(aucune)'}`);
    // La rangée eBay, si elle est là sans être cochée : ce qu'elle ouvre (le défaut de Julien, noté et capturé).
    if (!sites.includes('ebay') && rangs.includes('[data-dm-sans="ebay"]')) {
      await pg.click('[data-dm-sans="ebay"]').catch(() => {});
      const e = await noter('extension → rangée eBay');
      await capture(pg, `${vue}-${sites.join('+')}-2b-rangee-ebay`);
      dit(false, `${T} X la rangée eBay ouvre « ${e.url} » sans qu'eBay soit coché`, e.url);
    }
  });
  await essaie(`${T} P premiers pas`, async () => {
    // « Plus tard » ferme le démarrage ; puis Premiers pas, chaque rangée touchée une à une.
    await pg.click('[data-pn-plus-tard]').catch(() => {});
    await pg.waitForTimeout(800);
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=premierspas' })));
    const pp = await pg.waitForSelector('[data-premiers-pas]', { timeout: 15000 }).then(() => true).catch(() => false);
    dit(pp, `${T} P Premiers pas s'ouvre`);
    if (!pp) { await capture(pg, `${vue}-${sites.join('+')}-3-RATE`); return; }
    await pg.waitForTimeout(1500);
    const v = await noter('Premiers pas');
    await capture(pg, `${vue}-${sites.join('+')}-3-premiers-pas`);
    const etapes = await pg.$$eval('[data-pp-etape]', (l) => l.map((e) => e.getAttribute('data-pp-etape')));
    dit(true, `${T} P rangées : ${etapes.join(', ')}`);
    if (!sites.includes('ebay')) dit(!etapes.includes('ebay') && !etapes.includes('leboncoin') && !etapes.includes('vestiaire'), `${T} P aucune étape d'un site pas choisi`, etapes);
    const pageAutres = autres((await pg.$eval('[data-premiers-pas]', (e) => e.innerText).catch(() => '')));
    if (!sites.includes('ebay')) dit(!pageAutres.length, `${T} P la page ne nomme aucun site pas choisi`, pageAutres);
    // E : « Adresse e-mail » ⇒ le tuto de la boîte, rien d'autre.
    const avant = urls.length;
    const em = await pg.locator('[data-pp-etape="emails"]').first().click({ timeout: 5000 }).then(() => true).catch(() => false);
    dit(em, `${T} E la rangée « e-mail » de Premiers pas se touche`);
    if (em) {
      await pg.waitForSelector('[data-relier-ma-boite]', { timeout: 15000 }).catch(() => {});
      const e = await noter('Premiers pas → e-mail');
      await capture(pg, `${vue}-${sites.join('+')}-4-email`);
      dit(e.relier, `${T} E « e-mail » ouvre le tuto « Relier ma boîte »`, e.url);
      dit(!e.feuilles.some((f) => SITES_AUTRES.test(f)), `${T} E aucune feuille d'un autre site ne s'ouvre`, e.feuilles);
      dit(!ECRANS_AUTRES.test(e.url) && !urls.slice(avant).some((u) => ECRANS_AUTRES.test(u)), `${T} E aucun écran eBay / Leboncoin / Vestiaire`, urls.slice(avant));
    }
  });
  if (!sites.includes('ebay')) {
    const fautes = vusApres.filter((x) => x.feuilles.some((f) => SITES_AUTRES.test(f)) || ECRANS_AUTRES.test(x.url));
    dit(!fautes.length, `${T} après le choix : aucune feuille ni écran d'un site pas choisi`, fautes.map((x) => `${x.quoi}: ${x.url} ${x.feuilles.join(' | ').slice(0, 120)}`));
  }
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs);
  await o.ctx.close();
}

(async () => {
  if (!process.env.BANC_VITE && !fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`KO  pas de build dans ${DIST} (npm run build, ou BANC_DIST)`); process.exit(1); }
  const srv = process.env.BANC_VITE ? { close() {} } : H.serveur(DIST).listen(PORT);
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  for (const v of VUES) await parcours(nav, { ...v, sites: ['vinted'] });
  await parcours(nav, { ...VUES[0], sites: ['vinted', 'ebay'] });
  await nav.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO${SHOTS ? '   (captures : ' + SHOTS + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
