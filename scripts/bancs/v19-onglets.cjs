require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC v19-onglets (31 déc.) — LE PANNEAU DE L'EXTENSION ET L'APP À L'ORDINATEUR, MESURÉS CÔTE À CÔTE (1440, sombre).
//  Julien : « l'application doit avoir sur l'ordinateur les mêmes designs d'onglets que sur l'extension […] et pareil pour les boutons. »
//  Le VRAI panneau (vrm-badge.js + vrm-ui.js, _pont-panneau.cjs) et l'app construite (BANC_DIST), données INVENTÉES, aucun réseau.
//    R1  un même rôle a le même dessin calculé : onglet (hauteur, rayon, police, graisse), onglet choisi (barre, icône), titre de groupe,
//        « Chercher », titre de page, bouton d'une page, onglets d'une page (police, soulignement), interrupteur (51 × 31) ;
//    R2  l'icône de chaque onglet commun est la même (le tracé, au caractère près) ;
//    R3  la barre du haut : la pastille du compte ne recouvre ni le titre ni un bouton ; rien ne se chevauche ; UNE seule heure ;
//    R4  la page ne déborde pas ; la barre du haut reste en place quand la page défile ;
//    R5  « Chercher » ouvre la recherche, colonne dépliée et réduite.
//  MUTATION=onglet|police|cherche|heure : le défaut reposé dans la page ⇒ rouge. CAPTURES=<dossier> garde les images.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const D = require('./design-passe.cjs'), P = require('./_pont-panneau.cjs');
const { chromium, ouvrir, base, srv, PORT } = D;
const MUT = process.env.MUTATION || '', CAP = process.env.CAPTURES || '';
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
const MUTATIONS = { onglet: '.n-laterale-entree { height: 44px !important; min-height: 44px !important; }', police: '.n-vt-segment .n-segmente-choix { font-size: 16px !important; }', cherche: '.px-chercher { display: none !important; }', heure: '.vrm-main .px-maj { visibility: visible !important; }' };
const lireExt = (f) => { try { return fs.readFileSync(path.join(P.EXT, f), 'utf8'); } catch (_) { return ''; } };

const mesures = (roles) => { const racine = document.getElementById('vrm-badge') ? document.getElementById('vrm-badge').shadowRoot : document; const o = {};
  for (const [nom, sel] of Object.entries(roles)) { const e = [...racine.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) { o[nom] = null; continue; } const c = getComputedStyle(e), b = e.getBoundingClientRect();
    o[nom] = { h: Math.round(b.height), r: c.borderTopLeftRadius, t: c.fontSize, g: c.fontWeight, i: c.lineHeight, bas: c.borderBottomWidth, ombre: c.boxShadow.replace(/\s+/g, ' '), coul: c.color }; } return o; };
const icones = (sel, cle) => { const racine = document.getElementById('vrm-badge') ? document.getElementById('vrm-badge').shadowRoot : document; const o = {}; for (const e of racine.querySelectorAll(sel)) { const s = e.querySelector('svg'); if (s) o[cle.map((k) => e.getAttribute(k)).find(Boolean)] = s.innerHTML.replace(/\s*\/>/g, '></x>').replace(/><\/[a-z]+>/g, '>').replace(/\s+/g, ' '); } return o; };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  // ── le panneau
  const T0 = Date.now(), m = await P.monde({ store: { vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: 1440, hauteur: 1000, mobile: false, scheme: 'dark', robot: true });
  const FP = (() => { const x = /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(lireExt('background.js')); return x ? JSON.parse(x[1]) : []; })();
  await t.pg.evaluate((l) => { for (const js of l) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, FP.filter((f) => f !== 'vrm-depot.js').map(lireExt));
  await t.pg.waitForTimeout(700); await t.montrer(); await t.pg.waitForTimeout(1200);
  await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = [...r.querySelectorAll('.side6 [data-onglet-b="ventes"]')].find((x) => x.getClientRects().length); if (b) b.click(); }); await t.pg.waitForTimeout(1500);
  const pan = await t.pg.evaluate(mesures, { onglet: '.side6 .nav6:not([aria-current="page"])', choisi: '.side6 .nav6[aria-current="page"]', groupe: '.side6 .grp6', cherche: '.side6 .ch12-o', titre: '.tete6 h1', page: '.ven6-seg button:not([aria-pressed="true"])', pageOn: '.ven6-seg button[aria-pressed="true"]', bouton: '.vu-btn.vu-sec', plein: '.vu-btn.vu-plein' });
  const icoPan = await t.pg.evaluate(new Function('a', `return (${icones})(a[0], a[1])`), ['.side6 .nav6', ['data-onglet-b', 'data-nav9']]).catch(() => ({}));
  await t.fermer();
  // ── l'app
  await new Promise((r) => srv.listen(PORT, r));
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: true, b: base(), url: '/?tab=menu', api: (u) => (/mode=profil-avatar/.test(u) ? { ok: true, nomMasque: false, image: '', hash: 'banc' } : null) });
  await pg.addInitScript(() => { try { sessionStorage.setItem('banc_defaut_v2', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
  await pg.setViewportSize({ width: 1440, height: 1000 }); await pg.goto(`http://localhost:${PORT}/?tab=journee`); await pg.waitForSelector('[data-rail-natif] .n-laterale-entree', { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(2500);
  const muter = async () => { if (MUTATIONS[MUT]) await pg.addStyleTag({ content: `@layer vrm-panneau { html:root:root:root:root:root:root body ${MUTATIONS[MUT]} }` }); }; await muter();
  const aller = async (s) => { await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (e) e.click(); }, s); await pg.waitForTimeout(1500); await pg.waitForFunction(() => ![...document.querySelectorAll('.vrm-main .n-os')].some((e) => e.getClientRects().length && e.getBoundingClientRect().top < 1000), null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(500); };
  await aller('[data-espace-site="vinted"][data-espace-onglet="ventes"]');
  const app = await pg.evaluate(mesures, { onglet: '[data-rail-natif] .n-laterale-entree:not([aria-current="page"])', choisi: '[data-rail-natif] .n-laterale-entree[aria-current="page"]', groupe: '[data-rail-natif] .n-laterale-titre', cherche: '[data-px-chercher]', titre: '.vrm-main h1', page: '.vrm-main .n-vt-segment .n-segmente-choix:not([aria-checked="true"]):not([aria-selected="true"])', pageOn: '.vrm-main .n-vt-segment .n-segmente-choix:is([aria-checked="true"], [aria-selected="true"])', bouton: '.vrm-main .n-tt-outils .n-tt-bouton', plein: '.vrm-main .n-bouton[data-n-variante="plein"], .vrm-main .sb-btn-plein' });
  const egal = (role, cles) => { const a = pan[role], b = app[role]; dit(!!a && !!b && cles.every((k) => a[k] === b[k]), `R1 ${role} : ${cles.join(', ')} — le même que le panneau`, { panneau: a && Object.fromEntries(cles.map((k) => [k, a[k]])), app: b && Object.fromEntries(cles.map((k) => [k, b[k]])) }); };
  egal('onglet', ['h', 'r', 't', 'g', 'i', 'coul']); egal('choisi', ['h', 'r', 't', 'g', 'coul', 'ombre']); egal('groupe', ['h', 't', 'g', 'i', 'coul']); egal('cherche', ['h', 'r', 't', 'g']); egal('titre', ['t', 'g', 'i']);
  egal('page', ['h', 't', 'g', 'i', 'coul', 'bas']); egal('pageOn', ['h', 't', 'g', 'coul', 'bas']); egal('bouton', ['r', 't', 'g', 'i']); egal('plein', ['g'])   /* LE geste d'un écran est écrit en 16 à côté de son grand chiffre (proposition A de Julien) : la graisse seule se compare */;
  const icoApp = await pg.evaluate(new Function('a', `return (${icones})(a[0], a[1])`), ['[data-rail-natif] .n-laterale-entree', ['data-espace-onglet', 'data-nav-entree', 'data-n-panneau']]);
  for (const [a, b] of [['journee', 'accueil'], ['emails', null], ['annonces', 'annonces'], ['ventes', 'ventes'], ['achats', 'achats'], ['messages', 'messages'], ['garage', 'stock'], ['compta', 'comptabilite'], ['automatisations', 'automatisations'], ['ia', 'activite']]) if (b) dit(!!icoApp[a] && icoApp[a] === icoPan[b], `R2 ${a} : l'icône du panneau`, [icoApp[a], icoPan[b]]);
  // ── la barre du haut, écran par écran
  const ECRANS = [['Aujourd’hui', '[data-rail-natif] [data-nav-entree="journee"]'], ['Annonces', '[data-espace-site="vinted"][data-espace-onglet="annonces"]'], ['Ventes', '[data-espace-site="vinted"][data-espace-onglet="ventes"]'], ['Achats', '[data-espace-site="vinted"][data-espace-onglet="achats"]'], ['Messages', '[data-espace-site="vinted"][data-espace-onglet="messages"]'], ['Favoris', '[data-espace-site="vinted"][data-espace-onglet="favoris"]'], ['Stock', '[data-rail-natif] [data-nav-entree="garage"]'], ['Argent', '[data-rail-natif] [data-nav-entree="compta"]'], ['E-mails', '[data-rail-natif] [data-nav-entree="emails"]'], ['Automatisations', '[data-rail-natif] [data-n-panneau="automatisations"], [data-rail-natif] [data-nav-entree="automatisations"]'], ['L’IA', '[data-rail-natif] [data-nav-entree="ia"]']];
  for (const [nom, sel] of ECRANS) {
    await aller(sel); if (CAP) await pg.screenshot({ path: path.join(CAP, nom.replace(/[^a-z]/gi, '') + '.png') });
    const v = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 1; const h = [...m.querySelectorAll('h1')].find(vis);
      const l = []; if (h) { const r = document.createRange(); r.selectNodeContents(h); l.push(['titre', r.getBoundingClientRect()]); }
      for (const e of m.querySelectorAll('button, a[href], .px-maj-t, .n-tt-maj, .av3-puce')) { if (!vis(e) || e.closest('h1, [class*="n-ile"]')) continue;   // l'île (un avis qui passe) se pose par-dessus, puis s'en va
        const b = e.getBoundingClientRect(); if (b.top >= 0 && b.bottom <= 61) l.push([(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 28), b]); }
      const ch = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i][1], b = l[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) ch.push(l[i][0] + ' × ' + l[j][0]); }
      return { titre: h ? h.textContent : null, ch, heures: [...m.querySelectorAll('.px-maj-t, .n-tt-maj, .n-tb-lu')].filter(vis).filter((e) => e.getBoundingClientRect().top < 60).length, deborde: document.documentElement.scrollWidth - innerWidth }; });
    dit(!!v.titre && !v.ch.length, `R3 ${nom} : rien ne se chevauche dans la barre du haut`, v.ch.length ? v.ch : v); dit(v.heures <= 1, `R3 ${nom} : une seule heure`, v.heures); dit(v.deborde <= 0, `R4 ${nom} : aucun débordement`, v.deborde);
    const d = await pg.evaluate(async () => { const m = document.querySelector('.vrm-main'); const h = [...m.querySelectorAll('h1')].find((e) => e.getClientRects().length); if (m.scrollHeight - m.clientHeight < 200) return null; m.scrollTop = 180; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const y = h.getBoundingClientRect().top; m.scrollTop = 0; return y; });
    if (d !== null) dit(d >= 0 && d < 60, `R4 ${nom} : la barre du haut reste en place au défilement`, d);
  }
  // ── « Chercher »
  for (const reduite of [false, true]) {
    if (reduite) { await pg.locator('[data-rail-natif] .n-laterale-reduire').first().click().catch(() => {}); await pg.waitForTimeout(500); }
    await pg.locator('[data-px-chercher]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(700);
    dit(await pg.evaluate(() => !!document.querySelector('[data-recherche-ouverte="1"]')), `R5 « Chercher » ouvre la recherche (colonne ${reduite ? 'réduite' : 'dépliée'})`); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  }
  dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 2));
  await ctx.close(); await nav.close(); srv.close(); console.log(`\n${ko ? '❌' : '✅'} v19-onglets : ${ok} bons, ${ko} mauvais${MUT ? ` (MUTATION=${MUT})` : ''}`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc interrompu : ' + (e && e.message)); process.exit(1); });
