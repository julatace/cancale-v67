// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'ÉCRAN DES OFFRES DU PANNEAU (26 déc. 2026) : le même dessin que l'app, le tuto À CÔTÉ, le montant exact avant de confirmer
// ════════════════════════════════════════════════════════════════════════════
//  Le VRAI vrm-badge.js (harnais de grand-panneau.cjs) ; réponses du fond INVENTÉES à la vraie forme (limites et quantités lues de
//  api/_lib/plan-offres.js). 1440×900, 1280×800, 1024×768 et 390×844.
//   S1 sans sujet : aucun `data-tuto`, trois cartes alignées, aucune allumée ; S2 avec `stock` : l'hôte présent, à GAUCHE dès 900 px, au-dessus
//   (≤ 230 px) sinon ; Pro choisi ; SON bouton entier à l'écran sans défiler ; Starter et Elite à un toucher ; la ligne du sujet ;
//   S3 choisir une autre carte garde le MÊME hôte (le tuto ne recommence pas), fermer l'arrête ; S4 l'article touché est transmis ;
//   P1 un abonné Pro arrive sur Elite ; C1 « Passer à » : aperçu d'abord, la phrase dit les deux montants, rien ne part sans les deux
//   cases ; puis la date et le montant de CET aperçu ; C2 montant changé ⇒ redemandé ; D1 rien ne déborde, cibles ≥ 44 px (le rond compris).
//    node scripts/bancs/ext-offres-cartes.cjs [dossier de captures]    TUTO=<vrm-tuto.js> : le vrai tuto ; W=1440 : une largeur
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const path = require('path'), fs = require('fs'), os = require('os'); const { chromium } = require('playwright');
const RACINE = path.join(__dirname, '..', '..'), EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const vraiTuto = process.env.TUTO || (fs.existsSync(path.join(EXT, 'vrm-tuto.js')) ? path.join(EXT, 'vrm-tuto.js') : '');
const FAUX = "globalThis.vrmTuto = { n: 0, stop: 0, sait: (s) => s === 'stock', monter(h, s, a) { this.n++; this.a = a; h.innerHTML = '<i style=\"display:grid;place-items:center;height:100%;color:#5EC8CF\">tuto</i>'; return true; }, arreter() { this.stop++; } };";
const tuto = (vraiTuto ? fs.readFileSync(vraiTuto, 'utf8') + '\n;(() => { const v = globalThis.vrmTuto; globalThis.vrmTuto = { sait: v.sait, monter(h, s, x) { window.__tn = (window.__tn || 0) + 1; window.__ta = x; return v.monter(h, s, x); }, arreter() { window.__ts = (window.__ts || 0) + 1; return v.arreter(); } }; })();' : FAUX);
// Le tuto d'une autre branche (TUTO=…) lit ses textes `tu_…` dans SA table : on les ajoute à celle-ci.
const motsTuto = (ui) => { const v = vraiTuto && path.join(path.dirname(vraiTuto), 'vrm-ui.js'); if (!v || !fs.existsSync(v)) return ui; const l = fs.readFileSync(v, 'utf8').split('\n').filter((x) => /^\s+tu_\w+: \{/.test(x) && !ui.includes(x.trim().split(':')[0] + ':')); return ui.replace('    of8_titre: {', () => l.join('\n') + '\n    of8_titre: {'); };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), "Object.defineProperty(navigator, 'language', { get: () => " + JSON.stringify(process.env.LG || 'fr-FR') + " });\n" + motsTuto(lire('vrm-ui.js')) + '\n;\n' + tuto, fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const DOS = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'ext-offres-')); fs.mkdirSync(DOS, { recursive: true });
let ok = 0, ko = 0; const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
(async () => {
  const P = await import('file://' + path.join(RACINE, 'api/_lib/plan-offres.js')), eur = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';
  const PX = { extension: [P.PRIX_EXTENSION_CENTIMES, 9999], pro: [P.PRIX_PRO_CENTIMES, 19999], illimite: [P.PRIX_ILLIMITE_CENTIMES, 24999] };
  const reponse = (plan, ia) => ({ ok: true, connecte: true, plan, actif: plan !== 'gratuit', statut: plan === 'gratuit' ? null : 'active', finPeriode: '2027-01-14T10:00:00Z', annuleFinPeriode: false, peutGerer: plan !== 'gratuit', proprietaire: false, configure: true, paiementOuvert: true,
    essaiDispo: plan === 'gratuit', essaiJours: 3, lancement: null, mentionTva: 'franchise', droits: { plateformes: ['vinted'] }, places: undefined, retour: null,
    etatOffres: { iaEnLigne: !!ia, negociation: !!ia, ia: Object.fromEntries(['extension', 'pro', 'illimite'].map((k) => [k, { annonces: P.IA_EN_LIGNE[k].annonces, reponses: P.IA_EN_LIGNE[k].reponses }])) },
    grille: { gratuit: { id: 'gratuit', ouvert: true, texte: null, limites: P.LIMITES_OFFRES.gratuit }, ...Object.fromEntries(Object.entries(PX).map(([k, [m, a]]) => [k, { id: k, ouvert: true, texte: eur(m) + ' par mois', annuel: { ouvert: true, texte: eur(a) + ' par an', moisOfferts: 2 }, limites: P.LIMITES_OFFRES[k] }])) } });
  const AP = { sens: 'monte', plan: 'pro', planActuel: 'extension', dateProrata: 1000, valideS: 600, aujourdhui: 643, montantVu: 643, prochain: { centimes: 1999, le: '2027-01-14T10:00:00Z' } };
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const TAILLES = [[1440, 900], [1280, 800], [1024, 768], [390, 844]].filter(([w]) => !process.env.W || Number(process.env.W) === w);
  for (const [W, H] of TAILLES) {
    const page = async (plan, ia) => {
      const t = await ouvrir(nav, { scheme: 'dark', largeur: W, hauteur: H, mobile: W < 600, L: LISTES }), pg = t.pg; t.err = []; pg.on('pageerror', (e) => t.err.push(e.message));
      await pg.evaluate(([rep, ap]) => { const a = window.chrome.runtime.sendMessage; window.__chg = []; window.__file = [{ ok: true, apercu: ap }]; window.chrome.runtime.sendMessage = (m, cb) => { if (m && m.action === 'offresCompte') { if (m.quoi === 'changer') window.__chg.push(m); const r = m.quoi === 'lire' ? rep : m.quoi === 'changer' ? (window.__file.shift() || { ok: false, code: 'inconnu' }) : m.quoi === 'retour' ? { ok: true, retour: null } : { ok: false }; setTimeout(() => cb && cb(JSON.parse(JSON.stringify(r))), 0); return; }
        return a(m, m && m.action === 'etat' && cb ? (r) => { if (r) r.offre = { etat: 'lu', plan: rep.plan, prix: {}, droits: { numerosVrm: rep.plan !== 'extension' } }; cb(r); } : cb); }; }, [reponse(plan, ia), AP]);
      const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
      await pg.mouse.move(...b); await pg.mouse.click(...b); await pg.waitForTimeout(800);
      t.R = (f, a) => pg.evaluate(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot, v = r.querySelector('[data-offres-feuille]'), q = (s) => v && v.querySelector(s), qq = (s) => (v ? [...v.querySelectorAll(s)] : []); return (${f})(a);`), a);
      t.ouvre = async (attrs) => { await t.R(`(a) => { const c = r.querySelector('.carte'), b = document.createElement('button'); for (const [k, x] of Object.entries(a)) b.setAttribute(k, x); b.style.position = 'absolute'; c.appendChild(b); b.click(); b.remove(); }`, attrs); await pg.waitForTimeout(500); };
      t.clic = async (s) => { await t.R('(s) => { const e = q(s); if (e) e.click(); }', s); await pg.waitForTimeout(250); };
      t.cap = (n) => pg.screenshot({ path: path.join(DOS, `${n}-${W}.png`) }); return t;
    };
    const GEO = `() => { const V = v.getBoundingClientRect(), b = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height, vu: x.top >= Math.max(0, V.top) && x.bottom <= Math.min(innerHeight, V.bottom) + 0.5 && x.height > 0 }; };
      return { tuto: b(q('[data-tuto]')), of: b(q('.of8-l')), cartes: qq('.of8-o').map((e) => [e.getAttribute('data-of8-offre'), b(e)]), choisies: qq('.of8-choisie').map((e) => e.getAttribute('data-of8-offre')), bouton: b(q('.of8-choisie .of8-g button')), sujet: (q('[data-of8-sujet]') || {}).innerText || '', deborde: qq('.of8 *').filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.closest('[data-tuto]') && !e.matches('.of8-sr, .of8-rond, .of8-oh, .of8-tete') /* la zone de toucher du rond et de × dépasse exprès */).map((e) => e.className).slice(0, 4), larg: v.scrollWidth - v.clientWidth,
        petits: qq('button, a.vt6-cta, select, summary').filter((e) => e.getClientRects().length && !e.classList.contains('of8-rond') && !e.closest('[data-tuto]')).map((e) => [e.offsetHeight, e.className]).filter((x) => x[0] < 43.5).slice(0, 4), lignes: qq('[data-of8-lignes="pro"] li').map((e) => e.getAttribute('data-ok') + ' ' + e.innerText.trim()) }; }`;
    console.log(`\n── ${W} × ${H}`);
    { const t = await page('extension'); await t.ouvre({ 'data-offres-ouvrir': '' }); const g = await t.R(GEO); await t.cap('offres');
      dit(g.tuto === null && !g.choisies.length && g.cartes.length === 3, 'S1 sans sujet : pas de tuto, trois cartes, aucune allumée', g);
      if (W >= 1000) dit(Math.max(...g.cartes.map((c) => Math.abs(c[1].t - g.cartes[0][1].t) + Math.abs(c[1].h - g.cartes[0][1].h))) <= 1, 'S1 trois cartes de même hauteur, sur la même ligne', g.cartes);
      dit(g.lignes.length === 8 && g.lignes.some((l) => /paliers/.test(l)) && g.lignes.some((l) => /Chrome/.test(l)) && !g.lignes.some((l) => /25/.test(l)), 'S1 l’IA en ligne ne répond pas : « par paliers », « sur Chrome », aucun nombre promis', g.lignes);
      dit(!g.deborde.length && g.larg <= 0 && !g.petits.length, 'D1 rien ne déborde, cibles ≥ 44 px', [g.deborde, g.larg, g.petits]);
      await t.clic('[data-of8-fermer]');
      const art = String(((LISTES.annonces || {}).toutes || [{}])[0].id || ''); await t.ouvre({ 'data-offres-ouvrir': 'pro', 'data-offres-sujet': 'stock', 'data-offres-article': art }); await t.pg.waitForTimeout(500);
      const s = await t.R(GEO); await t.cap('stock');
      dit(s.tuto && s.choisies.join() === 'pro' && /automatiquement par VRM/.test(s.sujet), 'S2 sujet « stock » : l’emplacement, Pro déjà choisi, la ligne du haut', s);
      dit(s.tuto && (W >= 1000 ? s.tuto.r <= s.of.l && s.tuto.h >= 380 : s.tuto.b <= s.of.t && s.tuto.h <= 230), W >= 1000 ? 'S2 le tuto est à GAUCHE des offres' : 'S2 le tuto est au-dessus, compact', [s.tuto, s.of]);
      dit(s.bouton && s.bouton.vu, 'S2 le bouton de Pro est entier à l’écran, sans défiler', s.bouton);
      dit(s.cartes.length === 3 && s.cartes.every((c) => c[1].h >= 44) && !s.deborde.length && s.larg <= 0 && !s.petits.length, 'S2 Starter et Elite à un toucher ; rien ne déborde', [s.deborde, s.larg, s.petits]);
      const compte = () => t.pg.evaluate(() => ({ n: window.__tn || (window.vrmTuto || {}).n, a: window.__ta || (window.vrmTuto || {}).a, s: window.__ts || (window.vrmTuto || {}).stop || 0 }));
      let c = await compte(); dit(!art || (c.a && String(c.a.id) === art && !!c.a.titre), 'S4 l’article touché est transmis au tuto', c);
      await t.R("() => { q('[data-tuto]').__garde = 1; }"); await t.clic('[data-of8-offre="illimite"]'); await t.cap('stock-elite');
      dit(await t.R("() => q('[data-tuto]').__garde === 1 && q('.of8-choisie').getAttribute('data-of8-offre') === 'illimite'") && (await compte()).n === 1, 'S3 choisir Elite garde le même tuto, il ne recommence pas', await compte());
      await t.clic('[data-of8-fermer]'); dit((await compte()).s >= 1 && await t.R('() => !v'), 'S3 fermer arrête le tuto', await compte());
      // Le changement d'offre
      await t.ouvre({ 'data-offre-passer': 'pro' }); await t.clic('[data-of8-changer="pro"]'); const ph = await t.R("() => (q('[data-of8-phrase]') || {}).innerText || ''"); await t.R("() => { const e = q('.of8-payer'); if (e) e.scrollIntoView({ block: 'end' }); }"); await t.pg.waitForTimeout(200); await t.cap('changer');
      let chg = await t.pg.evaluate(() => window.__chg); dit(/6,43/.test(ph) && /19,99/.test(ph) && /janv/.test(ph) && chg.length === 1 && !chg[0].confirme, 'C1 l’aperçu d’abord : la phrase dit le montant exact, la suite et la date', [ph, chg]);
      await t.clic('[data-of8-changer-oui]'); chg = await t.pg.evaluate(() => window.__chg); dit(chg.length === 1, 'C1 sans SES deux cases, rien ne part', chg);
      for (const s2 of ['[data-of8-cgv]', '[data-of8-acces]', '[data-of8-risques]']) await t.clic(s2);
      await t.pg.evaluate((ap) => { window.__file = [{ ok: true, note: 'montant-change', apercu: { ...ap, aujourdhui: 700, montantVu: 700, dateProrata: 2000 } }, { ok: true, effet: 'immediat', le: null }]; }, AP);
      await t.clic('[data-of8-changer-oui]'); chg = await t.pg.evaluate(() => window.__chg); dit(chg.length === 2 && chg[1].confirme === true && chg[1].dateProrata === 1000 && chg[1].montantVu === 643 && chg[1].cgv === true && chg[1].accesImmediat === true, 'C1 le changement part à la date et au montant montrés', chg);
      dit(/7,00/.test(await t.R("() => (q('[data-of8-phrase]') || {}).innerText || ''")), 'C2 montant changé : le nouveau est montré et redemandé');
      await t.clic('[data-of8-changer-oui]'); chg = await t.pg.evaluate(() => window.__chg); dit(chg.length === 3 && chg[2].montantVu === 700 && (await t.R("() => (q('[data-of8-etat]') || { getAttribute: () => '' }).getAttribute('data-of8-etat')")) === 'ok', 'C2 puis accepté : fait', chg);
      dit(!t.err.length, 'aucune erreur', t.err); await t.ctx.close(); }
    { const t = await page('pro', true); await t.ouvre({ 'data-offre-passer': 'pro' }); const g = await t.R(GEO); await t.cap('depuis-pro');
      dit(g.choisies.join() === 'illimite', 'P1 un abonné Pro arrive sur Elite, déjà choisi', g.choisies); dit(g.lignes.some((l) => new RegExp('(?<!\\d)' + P.IA_EN_LIGNE.pro.annonces + '(?!\\d)').test(l) && new RegExp('(?<!\\d)' + P.IA_EN_LIGNE.pro.reponses + '(?!\\d)').test(l.replace(/[\s\u202f\u00a0]/g, '')))   /* 30 déc. : les quantités du plan (27 déc., Julien : 1000 réponses), plus un 500 écrit en dur */ && g.lignes.some((l) => /IA/.test(l) && /Négociation/.test(l)), 'P2 l’IA en ligne répond : les nombres et « par l’IA »', g.lignes); await t.ctx.close(); }
  }
  await nav.close(); console.log(`\n${ko ? '❌' : '✅'} ext-offres-cartes : ${ok} verts, ${ko} rouge(s) · ${DOS}`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(1); });
