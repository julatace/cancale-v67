// ════════════════════════════════════════════════════════════════════════════
//  BANC « premiers-pas » (15 déc.) — le premier jour guidé (récit : docs/passation/2026-12-15-premier-jour.md).
//  Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort). Il MESURE (data-*, nombres) :
//   R  RIEN REÇU — un compte neuf, base vide, aucune extension : la page dit « 0 sur N », AUCUNE case cochée.
//   P  PAS SU — la route des preuves d'adresse et celle de l'abonnement répondent 500 : ces deux étapes disent « pas su »,
//      jamais cochées.
//   D  DONNÉES REÇUES — l'extension (faux pont, à jour, connectée à CE compte VRM), un compte Vinted relié ET lu (une ligne
//      `harvest_*`), l'essai en cours : ces cases-là cochées, les autres non ; UN seul bouton plein ; toucher une étape
//      ne coche rien (le nombre ne bouge pas).
//   C  LA CARTE d'Aujourd'hui (« Bien démarrer » fini) : visible, son « × » la ferme, rechargée elle ne revient pas.
//   M  LE MENU DU COMPTE porte « Premiers pas » (ordinateur : la carte du compte ; téléphone : la photo).
//  `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures à REGARDER), `PARTIES=R,P,D,C,M`.
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5190 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'R,P,D,C,M');
const SRC_APP = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8');
const VERSION = (SRC_APP.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || '5.655.0';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const NEUF = () => new Date(Date.now() - 3600e3).toISOString();
const PLATEFORMES = { sites: ['vinted', 'leboncoin', 'ebay'], at: iso(0) };
const main = (extra = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: PLATEFORMES, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...extra });
const ABO_ESSAI = { ok: true, statut: 'trialing', finPeriode: new Date(Date.now() + 3 * 864e5).toISOString(), acces: true, configure: true };
const api = ({ preuves = 200, abo = 200 } = {}) => (u) => {
  if (/email-rattacher/.test(u) && /mode=preuves/.test(u)) return preuves === 200 ? { body: { ok: true, cloisonnee: true, adresses: { 'vendeuse.ux@exemple.test': { etat: 'envoye', retenue: false } } } } : { status: preuves, body: { ok: false } };
  if (/\/api\/compte/.test(u) && /mode=abonnement/.test(u)) return abo === 200 ? { body: ABO_ESSAI } : { status: abo, body: { ok: false } };
  return null;
};
// Le faux pont de l'extension (comme bridge.js) : à jour, connectée à CE compte VRM.
const pont = (pg) => pg.addInitScript(([uid, v]) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: v });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: v, code: v, vrm: { ok: true, connecte: true, user_id: uid }, vinted: { uid: '9001', login: 'compte_essai' }, cmds: {} } });
  });
  post({ __vmr: 'ready', version: v });
}, [H.UID, VERSION]);
const sonde = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-premiers-pas]');
  if (!p) return null;
  const etapes = Object.fromEntries([...p.querySelectorAll('[data-pp-etape]')].map((r) => [r.getAttribute('data-pp-etape'), r.getAttribute('data-pp-etat')]));
  const pleins = [...document.querySelectorAll('.n-page-contenu [data-n-action], [data-premiers-pas] .n-bouton-plein, [data-premiers-pas] [data-variante="plein"]')].filter((b) => b.closest('[data-premiers-pas]') && (b.matches('[data-variante="plein"], .n-bouton-plein') || /plein/.test(b.className))).length;
  return { n: p.getAttribute('data-premiers-pas'), fini: p.getAttribute('data-pp-fini'), etapes, courante: (document.querySelector('[data-pp-courante]') || {}).getAttribute ? document.querySelector('[data-pp-courante]').getAttribute('data-pp-courante') : null, pleins,
    texte: (p.innerText || '').slice(0, 1200) };
});
const attendreLu = (pg) => H.attendre(pg, async () => { const s = await sonde(pg); return !!s && !Object.values(s.etapes).includes('lecture'); }, 15000);
const cochees = (s) => Object.entries((s && s.etapes) || {}).filter(([, e]) => e === 'fait').map(([k]) => k);

async function partieR(nav, W, th) {
  const T = `[R ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api() });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  dit(!!s, `${T} R0 la page « Premiers pas » est montée`, s);
  // L'essai en cours est une donnée REÇUE (le serveur le dit) : c'est la seule case permise ici.
  dit(!!s && cochees(s).every((k) => k === 'abonnement'), `${T} R1 rien reçu ⇒ aucune case cochée (sauf l'essai, lu du serveur)`, s && s.etapes);
  dit(!!s && s.etapes.extension !== 'fait' && s.etapes.vinted !== 'fait' && s.etapes.emails !== 'fait', `${T} R2 extension, Vinted, e-mails : pas cochés`, s && s.etapes);
  dit(!!s && s.pleins <= 1, `${T} R3 un seul bouton plein`, s && s.pleins);
  dit(!o.journal.ecritures.some((e) => /vrm_premiers|premiers_pas/.test(e)), `${T} R4 l'écran n'écrit aucune case`, o.journal.ecritures);
  dit(!o.journal.erreurs.length, `${T} R5 aucune erreur de page`, o.journal.erreurs);
  await capture(o.pg, `pp-rien-${W}-${th}`);
  await o.ctx.close();
}

async function partieP(nav, W, th) {
  const T = `[P ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api({ preuves: 500, abo: 500 }) });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  dit(!!s && s.etapes.emails === 'passu' && s.etapes.abonnement === 'passu', `${T} P1 preuves et abonnement pas lus ⇒ « pas su »`, s && s.etapes);
  dit(!!s && !cochees(s).length, `${T} P2 « pas su » n'est jamais coché`, s && s.etapes);
  dit(!!s && /Pas pu vérifier|Could not check/.test(s.texte), `${T} P3 l'écran le DIT`, s && s.texte);
  await o.ctx.close();
}

async function partieD(nav, W, th) {
  const T = `[D ${W} ${th}]`;
  const lignes = [main(), { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } }];
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes, comptes: H.COMPTE, panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api() });
  await pont(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await H.attendre(o.pg, async () => { const s = await sonde(o.pg); return !!s && s.etapes.extension === 'fait'; }, 8000);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  dit(!!s && s.etapes.vinted === 'fait', `${T} D1 un compte Vinted relié ET lu ⇒ « Un onglet vinted.fr » coché`, s && s.etapes);
  dit(!!s && s.etapes.abonnement === 'fait', `${T} D2 l'essai lu du serveur ⇒ coché`, s && s.etapes);
  dit(!!s && s.etapes.emails === 'afaire' && s.etapes.leboncoin !== 'fait' && s.etapes.ebay !== 'fait', `${T} D3 adresse pas prouvée, Leboncoin et eBay sans donnée ⇒ pas cochés`, s && s.etapes);
  dit(!!s && s.etapes.extension === 'fait' && s.etapes.brancher === 'fait', `${T} D4 l'extension à jour, connectée à CE compte ⇒ installer et brancher cochés`, s && s.etapes);
  dit(!!s && s.pleins === 1 && !!s.courante, `${T} D5 l'étape en cours a UN bouton plein`, s && { p: s.pleins, c: s.courante });
  await capture(o.pg, `pp-page-${W}-${th}`);
  // Toucher une étape pas faite OUVRE son geste ; elle ne se coche pas.
  const avant = s && s.n;
  await o.pg.evaluate(() => { window.open = () => null; });
  await o.pg.locator('[data-pp-etape="leboncoin"]').first().click().catch(() => {});
  await o.pg.waitForTimeout(400);
  await o.pg.goto(`http://localhost:${PORT}/?tab=premierspas`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s2 = await sonde(o.pg);
  dit(!!s2 && s2.n === avant && s2.etapes.leboncoin !== 'fait', `${T} D6 un toucher ne coche rien (le compte ne bouge pas)`, [avant, s2 && s2.n]);
  await o.ctx.close();
}

async function partieC(nav, W, th) {
  const T = `[C ${W} ${th}]`;
  const lignes = [main(), { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } }];
  const base = { lignes, comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'journee', creeLe: NEUF(), api: api() });
  await pont(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  const vue = await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-pp-carte]')), 20000);
  const c = await o.pg.evaluate(() => { const x = document.querySelector('[data-pp-carte]'); return x ? { n: x.getAttribute('data-pp-carte'), bd: !!document.querySelector('[data-ux-bien-demarrer]'), suivante: (x.querySelector('[data-pp-carte-suivante]') || { getAttribute: () => '' }).getAttribute('data-pp-carte-suivante') } : null; });
  dit(vue && !!c && !c.bd && !!c.suivante, `${T} C1 « Bien démarrer » fini ⇒ la carte « Premiers pas », seule, avec l'étape suivante`, c);
  if (c) {
    await o.pg.locator('[data-pp-carte]').first().scrollIntoViewIfNeeded().catch(() => {});
    await capture(o.pg, `pp-carte-${W}-${th}`);
  }
  await o.pg.locator('[data-pp-masquer]').first().click().catch(() => {});
  await o.pg.waitForTimeout(500);
  dit(await o.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C2 son « × » la ferme`);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(6000);
  dit(await o.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C3 rechargée, elle ne revient pas (fermée pour de bon)`);
  await o.ctx.close();
  // Un compte d'avant ne la voit jamais.
  const o2 = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main(), lignes[1]], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: iso(60), api: api() });
  await o2.pg.waitForTimeout(7000);
  dit(await o2.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C4 un compte d'avant ne la voit pas`);
  await o2.ctx.close();
}

async function partieM(nav, W, th) {
  const T = `[M ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'journee', creeLe: iso(60), api: api() });
  await o.pg.waitForTimeout(4000);
  if (W >= 1000) await o.pg.locator('[data-nav-compte]').first().click().catch(() => {});
  else await o.pg.locator('[data-n-tete-profil], [data-hdr-profil], .vrm-hdr-profil, [aria-label*="profil" i]').first().click().catch(() => {});
  const vu = await H.attendre(o.pg, () => o.pg.evaluate(() => [...document.querySelectorAll('[data-pp-menu]')].some((e) => e.getBoundingClientRect().height > 0)), 5000);
  dit(vu, `${T} M1 « Premiers pas » est dans le menu du compte`);
  await capture(o.pg, `pp-menu-${W}-${th}`);
  if (vu) {
    await o.pg.locator('[data-pp-menu]').first().click().catch(() => {});
    dit(await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-premiers-pas]')), 10000), `${T} M2 il ouvre la page`);
  }
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist absent : npm run build'); process.exit(1); }
  const srv = H.serveur(DIST).listen(PORT);
  const nav = await nav0();
  try {
    for (const W of LARGEURS) for (const th of THEMES) {
      if (PARTIES.includes('R')) await essaie(`[R ${W} ${th}]`, () => partieR(nav, W, th));
      if (PARTIES.includes('D')) await essaie(`[D ${W} ${th}]`, () => partieD(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('P')) await essaie(`[P ${W} ${th}]`, () => partieP(nav, W, th));
      if (PARTIES.includes('C')) await essaie(`[C ${W} ${th}]`, () => partieC(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('M')) await essaie(`[M ${W} ${th}]`, () => partieM(nav, W, th));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
