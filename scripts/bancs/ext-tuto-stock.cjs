// LE TUTO DU NUMÉRO (vrm-tuto.js, sujet « stock ») ET LA CASE « N° » VERROUILLÉE — Julien, 26 déc.
//   node scripts/bancs/ext-tuto-stock.cjs [dossier de captures]        MUTATIONS=1 : chaque règle réaffaiblie doit rougir
//   A le tuto seul, à trois tailles d'hôte, 5 langues, titre très long, photo haute, carrée ou absente ; B le vrai panneau (vue-ext) :
//   la case « N° » d'un article ouvre l'offre avec CET article (Starter), et n'existe pas quand l'offre donne les numéros (Pro).
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const DOS = process.argv[2] || ''; if (DOS) fs.mkdirSync(DOS, { recursive: true });
const TAILLES = [['large', 640, 700], ['1280', 520, 560], ['compact', 390, 210]], LGS = ['fr-FR', 'en-GB', 'es-ES', 'it-IT', 'de-DE'];
const LONG = 'Baskets basses en daim vert forêt avec semelle blanche, très bon état, portées deux fois, taille 42 E';
const svg = (w, h) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#9aa1a8"/><circle cx="${w / 2}" cy="${h / 2}" r="40" fill="#2f5d50"/></svg>`);
const SRC = { tuto: lire('vrm-tuto.js'), ui: lire('vrm-ui.js'), badge: require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')) };
const MUT = [
  ['numéro différent sur le bordereau', 'tuto', '', '', (s) => s.replace('<div class="pa">${papier}${emp(cw)}</div>', '<div class="pa">${papier}${emp(cw).split(NUMERO).join("129")}</div>')],
  ['empreinte avant le contact', 'tuto', '', '', (s) => s.replace("op('emp-a', [0, 0], [C1, 0], [C1, 1])", "op('emp-a', [0, 0], [C1 - 300, 0], [C1 - 300, 1])")],
  ['tampon à côté', 'tuto', '', '', (s) => s.replace('- 54 * k * s, y', '- 20 * k * s, y')],
  ['« Exemple » retiré', 'tuto', '', '', (s) => s.replace("<span class=\"ex\" data-tuto-exemple>${esc(T('tu_exemple'))}</span>", '<span></span>')],
  ['boucle sans fin', 'tuto', '', '', (s) => s.replace("{ duration: D, fill: 'both' }", "{ duration: D, fill: 'both', iterations: Infinity }")],
  ['mouvement réduit ignoré', 'tuto', '', '', (s) => s.replace("c.calme = matchMedia('(prefers-reduced-motion: reduce)').matches", 'c.calme = false')],
  ['arrêt incomplet', 'tuto', '', '', (s) => s.replace('    c.boite.remove();\n', '')],
  ['un message au fond', 'tuto', '', '', (s) => s.replace('hote.appendChild(boite); cours = c;', "hote.appendChild(boite); cours = c; chrome.runtime.sendMessage({ action: 'x' });")],
  ['titre coupé', 'tuto', '', '', (s) => s.replace("placer(c); ajuster(r.querySelector('.ti'));", 'placer(c);')],
  ['photo étirée', 'tuto', '', '', (s) => s.replace('object-fit:cover', 'object-fit:fill')],
  ['case « N° » sans l’article', 'badge', '', '', (s) => s.replace(' data-offres-article="${esc(id || \'\')}"', '')],
  ['case « N° » retirée à 9,99 €', 'badge', '', '', (s) => s.replace('if (sansNum && !x.num && !LISTES) return caseVide9(x.id);', "if (sansNum && !x.num && !LISTES) return '';")],
];
let rouges = [], n = 0, muet = false; const dit = (ok, t, d) => { n++; if (!ok) rouges.push(t); if (!muet || !ok) if (!muet) console.log((ok ? '  ✓ ' : '  ✗ ') + t + (!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const etat = () => {   // lu dans la page
  const R = document.querySelector('[data-tuto-boite]').shadowRoot, q = (s) => [...R.querySelectorAll(s)], b = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((x) => Math.round(x * 10) / 10); };
  const vu = (e) => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
  const [achat, carte, papier] = ['achat', 'carte', 'feuille'].map((k) => R.querySelector(`[data-e="${k}"]`)), emp = [achat, carte, papier].map((o) => o.querySelector('[data-e="emp"]'));
  return { format: R.querySelector('.t').dataset.format, fin: R.querySelector('.t').dataset.fin, phrases: q('[data-tuto-phrase]').filter((e) => vu(e) > .5).map((e) => e.textContent), nPhrases: q('[data-tuto-phrase]').length, toutes: q('[data-tuto-phrase]').map((e) => e.textContent),
    exemple: q('[data-tuto-exemple]').filter((e) => vu(e) > .9).map((e) => [e.textContent, b(e)]), nums: emp.map((e) => e.textContent.trim()), vus: emp.map(vu), objets: [achat, carte, papier].map(b), emps: emp.map((e) => b(e)), outil: b(R.querySelector('[data-e="outil"] rect')), outilVu: vu(R.querySelector('[data-e="outil"]')),
    etats: ['brouillon', 'ligne', 'vendu'].filter((k) => vu(R.querySelector(`[data-e="${k}"]`)) > .5), lien: vu(R.querySelector('[data-e="lien"]')), lienB: b(R.querySelector('[data-e="lien"]')), hote: b(document.getElementById('h')), texte: R.querySelector('.t').innerText,
    coupes: q('.ti,.et>span,.bt,.pa em,.m b,.m small,.p>*,.ex').filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth || (e.matches('.ti') && (e.scrollHeight > e.clientHeight + 1 || getComputedStyle(e).webkitLineClamp !== 'none'))).map((e) => e.textContent),
    debord: q('.et>span,.pa em,.m b,.m small').filter((e) => { const p = e.closest('[data-e="carte"],[data-e="feuille"],[data-e="achat"]').getBoundingClientRect(), r = e.getBoundingClientRect(); return r.right > p.right + .5 || r.bottom > p.bottom + .5; }).map((e) => e.textContent),
    chevauche: (() => { const r = document.createRange(), em = papier.querySelector('em'); r.selectNodeContents(em); const x = r.getBoundingClientRect(), y = emp[2].getBoundingClientRect(); return vu(emp[2]) > .5 && x.right > y.left - 1 && x.left < y.right && x.bottom > y.top && x.top < y.bottom; })(),
    fit: q('img').map((i) => getComputedStyle(i).objectFit), props: [...new Set(R.getAnimations().flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)), jeu: [...new Set(R.getAnimations().map((a) => a.playState))], anims: R.getAnimations().length };
};
async function tuto(nav, S, tout) {
  for (const [nom, L, H] of TAILLES) for (const lg of nom === 'large' ? ['fr-FR'] : !tout ? ['fr-FR'] : nom === '1280' ? ['fr-FR', 'de-DE'] : LGS) {
    const c = await nav.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: DOS ? 2 : 1, locale: lg }), p = await c.newPage(), T = `${nom} ${lg.slice(0, 2)}`; const err = [], req = [];
    p.on('pageerror', (e) => err.push(e.message)); await p.setContent('<!doctype html><style>body{margin:0;background:#000}#h{width:100vw;height:100vh}</style><div id="h"></div>');
    await p.evaluate(() => { window.__env = []; const m = (k) => (...a) => { window.__env.push(k); const f = a[a.length - 1]; if (typeof f === 'function') f({}); }; window.chrome = { runtime: { sendMessage: m('message'), getURL: (x) => x }, storage: { local: { get: m('lire'), set: m('ecrire'), remove: m('retirer') } }, i18n: { getUILanguage: () => navigator.language } }; });
    await p.addScriptTag({ content: S.ui }); await p.addScriptTag({ content: S.tuto || ';' }); if (!(await p.evaluate(() => !!window.vrmTuto))) { dit(false, `${T} vrm-tuto.js absent`); await c.close(); continue; }
    await p.evaluate(() => { window.__env.length = 0; Storage.prototype.setItem = () => window.__env.push('local'); }); p.on('request', (r) => { if (!/^data:/.test(r.url())) req.push(r.url()); });
    const m = await p.evaluate(([t, photo]) => [vrmTuto.sait('stock'), vrmTuto.sait('nimporte'), vrmTuto.monter(document.getElementById('h'), 'nimporte'), vrmTuto.monter(document.getElementById('h'), 'stock', { id: '1', titre: t, photo })], [LONG, nom === 'large' ? svg(120, 180) : nom === '1280' ? svg(140, 140) : '']);
    dit(JSON.stringify(m) === '[true,false,false,true]', `${T} sujet connu monté, sujet inconnu refusé`, m);
    const a = async (t) => { await p.evaluate((t) => document.querySelector('[data-tuto-boite]').shadowRoot.getAnimations().forEach((x) => { x.pause(); x.currentTime = t; }), t); return p.evaluate(etat); };
    let s = await p.evaluate(etat); dit(s.exemple.length === 1 && s.exemple[0][1][0] >= 0 && s.exemple[0][1][1] >= 0, `${T} « Exemple » visible dès la première image`, s.exemple);
    dit(s.props.sort().join() === 'opacity,transform', `${T} transform et opacity seulement`, s.props); dit(!/[€$£]|\d+,\d\d/.test(s.texte.replace(LONG, '')), `${T} aucun montant`);
    dit(s.toutes.every((x) => x.replace(/[ :,.]+/g, ' ').trim().split(' ').length <= 8), `${T} une phrase courte par scène (8 mots au plus)`, s.toutes);
    const suite = []; for (const t of [800, 3000, 5000, 7600, 9100]) { s = await a(t); suite.push([s.phrases.length === 1 && s.phrases[0], s.etats.join(), s.vus.map((x) => (x > .5 ? 1 : 0)).join('')]); if (s.coupes.length || s.debord.length || s.chevauche) dit(false, `${T} à ${t} : aucun texte coupé ni recouvert`, [s.coupes, s.debord, s.chevauche]); if (DOS && !muet) await p.screenshot({ path: path.join(DOS, `${nom}-${lg.slice(0, 2)}-${t}.png`) }); }
    dit(new Set(suite.map((x) => x[0])).size === 5 && suite.every((x) => x[0]) && suite.map((x) => x[1]).join() === 'brouillon,ligne,vendu,vendu,vendu' && suite.map((x) => x[2]).join() === '000,010,011,011,111'.replace('011,011', '010,011'), `${T} les 4 scènes puis le résumé, chaque numéro posé à son tour`, suite);
    dit(s.nums.every((x) => x === 'N° 128'), `${T} le même numéro aux trois endroits`, s.nums); dit(s.lien > .9, `${T} l'achat est relié par un trait`);
    const pl = s.objets.map((o, i) => [o[2] - s.emps[i][2], s.emps[i][1] - o[1]]); dit(pl.every((x) => Math.abs(x[0] - pl[1][0]) < 1.2 && Math.abs(x[1] - pl[1][1]) < 1.2), `${T} à la même place sur les trois`, pl);
    dit([...s.objets, ...s.emps].every((r) => r[0] >= 0 && r[1] >= 0 && r[2] <= L + .5 && r[3] <= H + .5), `${T} rien ne sort du cadre à la fin`, s.objets);
    for (const [C, i] of [[2620, 1], [6080, 2]]) { const av = await a(C - 4), ap = await a(C + 1), o = ap.outil, e = ap.emps[i]; dit(av.vus[i] < .01 && ap.vus[i] > .99 && ap.outilVu > .99 && o[0] <= e[0] + 1 && o[1] <= e[1] + 1 && o[2] >= e[2] - 1 && o[3] >= e[3] - 1, `${T} contact ${i} : l'encre se pose sous le tampon, à l'image près`, [av.vus[i], ap.vus[i], o, e]); if (DOS && !muet) await p.screenshot({ path: path.join(DOS, `${nom}-${lg.slice(0, 2)}-contact${i}.png`) }); }
    if (nom !== 'compact') { dit(s.fit.length > 0 && s.fit.every((x) => x === 'cover'), `${T} photo jamais déformée`, s.fit); }
    if (nom === 'large' || nom === 'compact') {
      await p.evaluate(() => document.querySelector('[data-tuto-boite]').shadowRoot.getAnimations().forEach((x) => { x.currentTime = 9000; x.play(); })); await p.waitForTimeout(700); s = await p.evaluate(etat);
      dit(s.jeu.join() === 'finished' && s.fin === '1', `${T} il finit et ne recommence pas seul`, [s.jeu, s.fin]);
      const rev = await p.evaluate(async () => { const R = document.querySelector('[data-tuto-boite]').shadowRoot, b = R.querySelector('[data-tuto-revoir]'); await new Promise((r) => setTimeout(r, 300)); const o = getComputedStyle(b).opacity, h = b.getBoundingClientRect().height; b.click(); const a = R.getAnimations(); return [Number(o) > .9, h >= 44, a.every((x) => x.playState === 'running' && x.currentTime < 200)]; }); dit(rev.every(Boolean), `${T} « Revoir » : 44 px, il rejoue du début`, rev);
      await a(5000); await p.setViewportSize(nom === 'large' ? { width: 390, height: 210 } : { width: 640, height: 700 }); await p.waitForTimeout(200); const t = await p.evaluate(() => { const R = document.querySelector('[data-tuto-boite]').shadowRoot; return [R.querySelector('.t').dataset.format, R.getAnimations()[0].currentTime]; }); dit(t[0] === (nom === 'large' ? 'bas' : 'haut') && t[1] >= 4999 && t[1] < 6500, `${T} fenêtre redimensionnée : l'autre mise en page, au même instant`, t);
    }
    const envoi = await p.evaluate(() => window.__env); dit(!req.length && !envoi.length, `${T} aucune requête, aucun message, aucune écriture`, [req, envoi]);
    const ar = await p.evaluate(() => { const R = document.querySelector('[data-tuto-boite]').shadowRoot, h = document.getElementById('h'); vrmTuto.monter(h, 'stock'); const un = h.children.length; vrmTuto.arreter(); return [un, h.children.length, R.getAnimations().length, document.getAnimations().length]; }); dit(ar.join() === '1,0,0,0', `${T} un seul à la fois ; arrêté, il ne reste rien`, ar);
    const parti = await p.evaluate(async () => { const h = document.getElementById('h'), x = document.createElement('div'); x.style.cssText = 'width:100%;height:100%'; h.appendChild(x); vrmTuto.monter(x, 'stock'); const f = x.firstElementChild; x.remove(); await new Promise((r) => setTimeout(r, 200)); return x.children.length + f.shadowRoot.getAnimations().length; }); dit(parti === 0, `${T} l'hôte quitte la page : arrêt seul`, parti);
    dit(!err.length, `${T} aucune erreur`, err); await c.close();
  }
  const c = await nav.newContext({ viewport: { width: 520, height: 560 }, reducedMotion: 'reduce', locale: 'fr-FR' }), p = await c.newPage(); await p.setContent('<!doctype html><style>body{margin:0}#h{width:100vw;height:100vh}</style><div id="h"></div>'); await p.addScriptTag({ content: S.ui }); await p.addScriptTag({ content: S.tuto || ';' });
  if (S.tuto) { await p.evaluate(() => vrmTuto.monter(document.getElementById('h'), 'stock')); const s = await p.evaluate(etat); dit(s.jeu.join() === 'finished' && s.vus.every((x) => x > .99) && s.fin === '1' && s.outilVu < .01, 'mouvement réduit : l’état final, fixe, tout de suite', [s.jeu, s.vus]); } await c.close();
}
async function panneau(nav, S) {
  const acc = lire('vrm-accueil.js'); dit(/data-offres-ouvrir="pro" data-offres-sujet="\$\{\{[^}]*stock: 'stock', achats: 'stock'/.test(acc), 'accueil : « Stock » et « Achats » d’« Avec Pro » portent le sujet du tuto');
  const B = __dirname, GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
  const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(B, 'x.cjs')), S.badge, S.ui + '\n' + lire('vrm-pages.js') + '\n' + lire('vrm-cloud.js') + '\n' + lire('vrm-accueil.js') + '\n' + S.tuto, '');
  for (const plan of ['extension', 'pro']) for (const vue of ['liste', 'grille']) {
    const t = await ouvrir(nav, { scheme: 'dark', largeur: 1440, hauteur: 900, mobile: false, L: LISTES }), err = []; t.pg.on('pageerror', (e) => err.push(e.message)); const T = `panneau ${plan} ${vue}`;
    await t.pg.evaluate((plan) => { const a = window.chrome.runtime.sendMessage, pro = plan !== 'extension', N0 = Date.now.bind(Date); Date.now = () => N0() + 90000; window.__env = []; const offre = { etat: 'lu', plan, quotas: null, droits: { plateformes: ['vinted'], kops: pro, numerosVrm: pro, stock: pro, compta: pro, ia: pro }, prix: {}, at: N0() }; window.chrome.runtime.sendMessage = (m, cb) => { window.__env.push(m.action); return a(m, cb ? (r) => { if (m.action === 'etat' && r) r.offre = offre; cb(r); } : undefined); }; }, plan);
    const R = (f, a) => t.pg.evaluate(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot; return (${f})(r, a);`), a);
    const b = await R('(r) => { const x = r.querySelector(".btn").getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; }'); await t.pg.mouse.click(...b); await t.pg.waitForTimeout(700);
    for (const q of ['[data-vx-maj]', '[data-onglet-b="annonces"]', `[data-ann-vue="${vue}"]`]) { await R('(r, q) => { const e = r.querySelector(q); if (e) e.click(); }', q); await t.pg.waitForTimeout(500); }
    const s = await R('(r) => { const l = [...r.querySelectorAll("[data-annonces] > .rangs > li, ul[data-annonces] > li")]; const c = [...r.querySelectorAll("[data-num-verrou]")]; return { l: l.length, deja: l.filter((x) => x.querySelector(".num5:not([data-num-verrou])")).length, c: c.map((x) => { const li = x.closest("li"); return [x.dataset.numVerrou, x.dataset.offresArticle, (li.querySelector("[data-annonce]") || {dataset:{}}).dataset.annonce, x.dataset.offresSujet, x.dataset.offresOuvrir, Math.round(x.getBoundingClientRect().height), x.scrollWidth <= x.clientWidth, x.getAttribute("aria-label").length > 10, li.querySelectorAll(".plaque").length === 0]; }) }; }');
    if (DOS && !muet) await t.pg.screenshot({ path: path.join(DOS, `panneau-${plan}-${vue}.png`) });
    if (plan === 'pro') { dit(s.l > 3 && !s.c.length, `${T} : aucune case verrouillée`, s); await t.ctx.close(); continue; }
    dit(s.l > 3 && s.c.length > 0 && s.c.length + s.deja === s.l && s.c.every((x) => x[0] && x[1] === x[0] && x[2] === x[0] && x[3] === 'stock' && x[4] === 'pro' && x[5] >= 32 && x[6] && x[7] && x[8]), `${T} : une case « N° » par article (un N° déjà écrit reste montré), qui porte CET article vers l'offre`, s);
    await R('(r) => { const e = r.querySelector("[data-num-verrou]"); if (e) e.click(); }'); await t.pg.waitForTimeout(500);
    const o = await R('(r) => ({ f: !!r.querySelector("[data-offres-feuille]"), fiche: !!r.querySelector("[data-fiche]"), env: window.__env.filter((x) => /payer|numero/i.test(String(x))) })'); dit(o.f && !o.fiche && !o.env.length, `${T} : la toucher ouvre l'écran des offres, sans fiche ni paiement ni N°`, o);
    const tu = await R('(r) => { const b = r.querySelector(".of8-tuto [data-tuto-boite]"), h = b && b.shadowRoot; return { boite: !!b, haut: b ? Math.round(b.getBoundingClientRect().height) : 0, anims: h ? h.getAnimations().length : 0, titre: h ? h.textContent : "" }; }'); dit(tu.boite && tu.haut > 150 && tu.anims > 0, `${T} : le tuto s'ouvre et joue à côté des offres`, tu);
    await R('(r) => { const e = r.querySelector("[data-of8-fermer]"); if (e) e.click(); }'); await t.pg.waitForTimeout(250); dit(await R('(r) => !r.querySelector("[data-tuto-boite]")'), `${T} : fermer l'écran arrête le tuto`);
    if (DOS && !muet) await t.pg.screenshot({ path: path.join(DOS, `panneau-${plan}-${vue}-offres.png`) });
    dit(!err.length, `${T} : aucune erreur`, err); await t.ctx.close();
  }
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const quoi = process.env.QUOI || '', part = (process.env.PART || '').split('-').map(Number);
  if (!process.env.MUTATIONS) { if (quoi !== 'panneau') await tuto(nav, SRC, true); if (quoi !== 'tuto') await panneau(nav, SRC); }
  else { muet = true; let ko = 0; for (const [nom, f, , , m] of part[1] ? MUT.slice(part[0], part[1]) : MUT) { rouges = []; const S = { ...SRC, [f]: m(SRC[f]) }; if (S[f] === SRC[f]) { console.log('  ✗ mutation sans prise : ' + nom); ko++; continue; } try { await (f === 'badge' ? panneau : tuto)(nav, S, false); } catch (e) { rouges.push(e.message); } console.log((rouges.length ? '  ✓ rouge : ' : '  ✗ RESTE VERT : ') + nom + (rouges[0] ? ' — ' + rouges[0].slice(0, 110) : '')); if (!rouges.length) ko++; } rouges = ko ? ['mutations'] : []; n = MUT.length; }
  await nav.close(); console.log(rouges.length ? `✗ ${rouges.length} rouge(s) sur ${n}` : `✓ ext-tuto-stock : ${n} contrôles verts`); process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(1); });
