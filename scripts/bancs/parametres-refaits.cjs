// ════════════════════════════════════════════════════════════════════════════
//  BANC — PARAMÈTRES ET ADMINISTRATION REFAITS (26 déc. 2026)
//  Julien : « un design nouveau sur tous les onglets », « pour tout le monde », « que des données, pas beaucoup de phrases ».
//  A  ordinateur : Paramètres s'ouvre sur « Vue générale » — les cases d'état, puis UNE carte par catégorie du sommaire ; téléphone :
//     trois cases, puis les catégories ;
//  I  INVENTAIRE : chaque rangée de réglage joignable AVANT (scripts/bancs/_inventaire-parametres.cjs, relevé sur le code d'avant par
//     `INVENTAIRE=1`) l'est encore — page par page, sous-page par sous-page ; aucune perdue ;
//  P  PHRASES : aucune phrase de plus de 8 mots sur la page d'accueil ; sur les autres pages, jamais plus que PLAFOND_PHRASES ;
//  C  CADRES : une page ne porte aucun texte hors d'un cadre sauf son titre ; rien ne déborde ;
//  D  Administration : des graphiques et des chiffres (≥ 4 dessins dans « Vue », ≥ 6 dans « Essentiel »), les états « — » gardés,
//     au plus une phrase longue visible par onglet.
//  Offres : proprio, gratuit, extension (Starter), pro, illimite (Elite), neuf. Base INVENTÉE (admin-stats.cjs). `BANC_URL`, `BANC_DIST`,
//  `LARGEURS`, `THEMES`, `OFFRES`, `PARTIES`, `SHOTS`. Preuve : rouge sur le code d'avant (A, P, D) ; MUTATION=1 retire une rangée ⇒ I rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';   // le vrai écran d'aujourd'hui, pas le DOM d'avant des vieux bancs
const fs = require('fs'), path = require('path'), http = require('http');
const F = require('./admin-stats.cjs'), RICHE = require('./_administration-riche.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('LARGEURS', '1440,390').map(Number), THEMES = liste('THEMES', 'sombre'), OFFRES = liste('OFFRES', 'proprio'), PARTIES = new Set(liste('PARTIES', 'A,I,P,C,D'));
const SHOTS = process.env.SHOTS || '', DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const FICHIER = path.join(__dirname, '_inventaire-parametres.cjs');
// Les pages dont le TEXTE est le contenu : le journal des nouveautés, tes données (RGPD), « Sécurité des données » (vocabulaire gardé).
const PAGES_DE_TEXTE = ['aide/quoi-de-neuf', 'securite-donnees/tes-donnees', 'securite-donnees/securite', 'securite-donnees/conditions'];
// Ailleurs, ce qui reste sont des lignes d'état, d'erreur ou un mode d'emploi (SMS, QR, imprimante) : comptées, jamais plus qu'aujourd'hui.
const PLAFOND_PHRASES = 74;
let ko = 0; const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 700) : ''}`); };

const mesurer = () => {
  const vis = (e) => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && s.clipPath === 'none' && !e.closest('[hidden]'); };
  const m = document.querySelector('.vrm-main'), phrases = [], vus = new Set();
  const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    let e = w.currentNode.parentElement; while (e && getComputedStyle(e).display === 'inline') e = e.parentElement;
    if (!e || vus.has(e)) continue; vus.add(e);
    if (!vis(e) || (e.closest('details:not([open])') && !e.closest('summary')) || e.closest('.vrm-sr-seul, .vg-sr, select, option, textarea')) continue;
    const t = [...e.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && getComputedStyle(n).display === 'inline')).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (t.split(' ').filter((x) => /\p{L}/u.test(x)).length > 8) phrases.push(t);
  }
  const r = document.querySelector('.vrm-set');
  return { phrases, rangees: [...m.querySelectorAll('[data-reglage-id]')].filter(vis).map((e) => e.getAttribute('data-reglage-id')),
    sous: [...m.querySelectorAll('[data-sous-ouvrir]')].filter((e) => vis(e) && !e.closest('.vrm-pm-sommaire')).map((e) => e.getAttribute('data-sous-ouvrir')),
    ouvert: r ? r.getAttribute('data-sous-ecran-ouvert') : '', deborde: document.documentElement.scrollWidth > window.innerWidth + 1 };
};

async function parcours(nav, W, theme, offre, droits) {
  const T = `[${W} ${theme} ${offre}]`, plan = { gratuit: 'gratuit', neuf: 'gratuit', extension: 'extension', pro: 'pro', illimite: 'illimite' }[offre];
  const abo = offre === 'proprio' ? {} : { configure: true, modeTest: true, obligatoire: true, plan, statut: plan === 'gratuit' ? null : 'active', actif: plan !== 'gratuit', acces: plan !== 'gratuit', lecture: true, peutGerer: true, finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), droits: droits(plan) };
  const o = await F.ouvrir(nav, { W, H: 900, sombre: theme === 'sombre', tab: 'settings', proprio: offre === 'proprio', abo, sansCompte: offre === 'neuf', creeIlYa: offre === 'neuf' ? 0 : 30, base: process.env.BANC_URL || '',
    api: (u) => (/mode=(pilotage|proprietaire|abonnement|confidentialite)/.test(u) ? null : { __status: 503, ok: false, raison: 'base' }) });
  const pg = o.pg, vues = {};
  await F.attendre(pg, () => F.visible(pg, '[data-categorie-ouvrir]'), 40000); await pg.waitForTimeout(1200);
  const a = await pg.evaluate(() => { const v = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length); return { etats: v('[data-pr-etat]').length, cartes: v('[data-pr-carte]').map((e) => e.getAttribute('data-pr-carte')), cats: [...new Set(v('[data-categorie-ouvrir]').map((e) => e.getAttribute('data-categorie-ouvrir')))] }; });
  if (PARTIES.has('A')) {
    if (W >= 1024) { const m = a.cats.filter((c) => c !== 'compte' && !a.cartes.includes(c)); dit(a.etats >= 1 && a.cartes.length && !m.length, `${T} A « Vue générale » : ${a.etats} états, une carte par catégorie (${a.cartes.length})`, `sans carte : ${m.join(',')}`); }
    else dit(a.etats >= 1 && a.etats <= 3, `${T} A téléphone : ${a.etats} cases d'état au-dessus des catégories`);
  }
  const accueil = await pg.evaluate(mesurer); vues.accueil = accueil;
  const vusSous = new Set(), rangees = new Set(accueil.rangees);
  const aller = async (c, chemin) => { if (!(await pg.$('.vrm-set'))) { await pg.goto(new URL('/?tab=settings', pg.url()).href, { waitUntil: 'domcontentloaded' }); await F.attendre(pg, () => F.visible(pg, '.vrm-set'), 20000); await pg.waitForTimeout(500); }   // une rangée qui ouvre un autre écran
    await pg.evaluate((x) => { window.__vrmCategorieDemandee = x; window.dispatchEvent(new Event('vrm:parametres-categorie')); }, c); await pg.waitForTimeout(180);
    for (const s of chemin) { if (!(await F.cliquerVisible(pg, `[data-sous-ouvrir="${s}"]`))) return false; await pg.waitForTimeout(260); } return true; };
  const visiter = async (c, chemin) => {
    if (!(await aller(c, chemin))) return; await pg.waitForTimeout(260); if (!(await pg.$('.vrm-set'))) return;
    const m = await pg.evaluate(mesurer), nom = [c, ...chemin].join('/'); vues[nom] = m; m.rangees.forEach((x) => rangees.add(x)); m.sous.forEach((x) => rangees.add(x));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${offre}-${W}-${theme}-${nom.replace(/\//g, '__')}.png`) }); }
    for (const s of m.sous) if (!vusSous.has(s)) { vusSous.add(s); await visiter(c, [...chemin, s]); }
  };
  for (const c of a.cats) await visiter(c, []);
  if (process.env.INVENTAIRE === '1') return { offre, W, rangees: [...rangees].sort() };
  if (PARTIES.has('I') && fs.existsSync(FICHIER)) { const avant = (require(FICHIER)[offre + ':' + (W < 600 ? 'tel' : 'ordi')]) || null; if (avant) { if (process.env.MUTATION === '1') rangees.delete(avant[0]); const p = avant.filter((x) => !rangees.has(x)); dit(!p.length, `${T} I ${avant.length} réglages d'avant, tous joignables`, p.join(', ')); } }
  if (PARTIES.has('P')) { const L = Object.entries(vues).filter(([n]) => !PAGES_DE_TEXTE.includes(n)).flatMap(([n, v]) => v.phrases.map((t) => `${n} : ${t.slice(0, 90)}`)); dit(L.length <= PLAFOND_PHRASES, `${T} P phrases de plus de 8 mots : ${L.length} sur ${Object.keys(vues).length} pages (plafond ${PLAFOND_PHRASES})`, L.slice(0, 8).join(' ¦ ')); dit(!vues.accueil.phrases.length, `${T} P aucune sur la page d'accueil`); if (process.env.TOUT) L.forEach((x) => console.log('    ' + x)); }
  if (PARTIES.has('C')) { const L = Object.entries(vues).filter(([, v]) => v.deborde).map(([n]) => n); dit(!L.length, `${T} C rien ne déborde`, L.join(',')); }
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close(); return null;
}

async function administration(nav, W, theme) {
  const T = `[${W} ${theme} administration]`;
  const o = await F.ouvrir(nav, { W, H: 900, sombre: theme === 'sombre', tab: 'administration', proprio: true, base: process.env.BANC_URL || '', api: RICHE.api(F.PILOTAGE) });
  const pg = o.pg; await F.attendre(pg, () => F.visible(pg, '[data-admin-onglet="stats"]'), 40000);
  const compter = () => pg.evaluate(() => { const v = (s) => [...document.querySelectorAll('.vrm-admin-panneau ' + s)].filter((e) => e.getClientRects().length).length; return { dessins: v('.ad-serie svg') + v('.ad-barres') + v('.ad-mois'), chiffres: v('.ad-chiffre'), cadres: v('.ad-cadre') }; });
  await F.cliquerVisible(pg, '[data-admin-onglet="pilotage"]'); await F.attendre(pg, () => F.visible(pg, '[data-pilotage="lu"]'), 15000); await pg.waitForTimeout(500);
  const secouer = () => pg.waitForTimeout(250);
  let c = await compter(); dit(c.dessins >= 4 && c.chiffres >= 6, `${T} D « Essentiel » : ${c.dessins} dessins, ${c.chiffres} chiffres`);
  let p = await pg.evaluate(mesurer); dit(p.phrases.length <= 1, `${T} D « Essentiel » : au plus une phrase longue`, p.phrases.join(' ¦ '));
  for (const k of ['jour', 'comptes', 'activite', 'avis']) { await F.cliquerVisible(pg, `[data-pilotage-onglet="${k}"]`); await secouer(); c = await compter(); p = await pg.evaluate(mesurer); dit(c.cadres + c.chiffres >= 2 && !p.deborde, `${T} D « Comptes et abonnés · ${k} » : ${c.dessins} dessins, ${c.chiffres} chiffres, rien ne déborde`); dit(p.phrases.length <= 1, `${T} D « ${k} » : au plus une phrase longue`, p.phrases.join(' ¦ ')); }
  if (W < 600) { await F.cliquerVisible(pg, '[data-admin-retour-liste]'); await pg.waitForTimeout(300); }
  await F.cliquerVisible(pg, '[data-admin-onglet="stats"]'); await F.attendre(pg, () => F.visible(pg, '[data-adst-etat="lu"]'), 15000);
  for (const k of ['vue', 'utilisateurs', 'temps', 'usage', 'ventes', 'extension', 'argent', 'bilan', 'entonnoir', 'donnees', 'couts', 'retours']) {
    await F.cliquerVisible(pg, `[data-adst-onglet="${k}"]`); await pg.waitForTimeout(350);
    c = await compter(); p = await pg.evaluate(mesurer);
    dit(c.cadres >= 1 && c.dessins + c.chiffres >= 2 && (k !== 'vue' || c.dessins >= 4), `${T} D « ${k} » : ${c.dessins} dessins, ${c.chiffres} chiffres`);
    const max = k === 'bilan' || k === 'retours' ? 2 : 1;   // la raison d'une ligne pas lue ; le mot d'un vendeur
    dit(p.phrases.length <= max && !p.deborde, `${T} D « ${k} » : au plus une phrase longue, rien ne déborde`, (p.deborde ? 'déborde ; ' : '') + p.phrases.join(' ¦ '));
  }
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await F.preparer();
  const { droitsDuPlan } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js')).href);
  let srv = null;
  if (!process.env.BANC_URL) { const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
    srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const x = path.join(DIST, f); if (!x.startsWith(DIST) || !fs.existsSync(x)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': M[path.extname(x)] || 'application/octet-stream' }); r.end(fs.readFileSync(x)); });
    await new Promise((ok) => srv.listen(F.PORT, ok)); }
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const releve = {};
  try { for (const W of LARG) for (const th of THEMES) { for (const of of OFFRES) { const r = await parcours(nav, W, th, of, droitsDuPlan); if (r) releve[of + ':' + (W < 600 ? 'tel' : 'ordi')] = r.rangees; } if (PARTIES.has('D') && !process.env.INVENTAIRE) await administration(nav, W, th); } }
  finally { await nav.close(); if (srv) srv.close(); }
  if (process.env.INVENTAIRE === '1') { const d = fs.existsSync(FICHIER) ? { ...require(FICHIER), ...releve } : releve; fs.writeFileSync(FICHIER, "// Les réglages joignables AVANT la refonte du 26 déc. (relevés par INVENTAIRE=1 sur le code d'avant) : des noms de rangées, aucune donnée.\nmodule.exports = " + JSON.stringify(d, null, 1) + ';\n'); console.log(Object.entries(d).map(([k, v]) => k + ' ' + v.length).join(' · ')); return; }
  console.log(ko ? `\n${ko} KO` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
