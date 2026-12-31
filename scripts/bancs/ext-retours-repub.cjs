// ════════════════════════════════════════════════════════════════════════
//  BANC « ANNONCES : EN RETOUR, VENTE ANNULÉE, REPUBLIER » (31 déc., <revenues-annonces-regle>)
//  Julien : « sur les retours, je vais pouvoir republier les articles : dans les annonces, dans les statuts, mettre aussi les en
//  retour et les ventes annulées ; comme ça je peux moi-même les publier ». Et sa capture « Retours 3 » : deux cartes disaient
//  « Commande livrée ! » / « Commande expédiée… » alors que la vente est en retour (440 relu).
//  Le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vinted.fr ; le faux `chrome` rend la FORME de `carteListes` (le fond est jugé
//  par scripts/audit-annonces-revenues.cjs et audit-repub-sans-ancienne.cjs). Données INVENTÉES.
//   B1 · le menu Statut porte « En retour 1 » et « Vente annulée 1 » (les compteurs du fond)
//   B2 · « En retour » coché : seul l'article revenu (au dressing « vendu ») est montré, son statut écrit « En retour »
//   B3 · « Vente annulée » en plus : l'article hors dressing s'ajoute ; « En vente » n'est jamais dedans
//   B4 · tout cocher ⇒ « Republier » ⇒ l'atelier ; « Lancer » envoie `atelierLancer` avec CES deux identifiants, confirmé
//   B5 · Ventes → Retours : 3 cartes ; celles dont Vinted affiche « Commande livrée ! » / « Commande expédiée… » disent
//        « Retour demandé » (le texte de Vinted en sous-titre) ; la vraie « Retournée à l'expéditeur » reste telle quelle
//   B7 · Accueil : « N°206 · Sac inventé cuir noir est revenu chez toi » (`ventes.revenus` du fond, <revenu-chez-toi-regle>) ;
//        « Republier » ⇒ l'atelier avec CET article seul, écarté (`vrm_revenus_vus` 111:id) ; « Plus tard » ⇒ disparaît, écarté
//   B6 · aucune erreur de page ; cibles ≥ 44 px dans le menu Statut
//  Captures à REGARDER : $BANC_CAPTURES (ou /tmp) ext-retours-*.png. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
// vrm-ui.js (textes) puis vrm-pages.js (le style des cartes Retours / Litiges, `.rt11`), comme le manifeste les charge.
const UI = ['vrm-ui.js', 'vrm-pages.js', 'vrm-accueil.js'].map((f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '')).join('\n;\n');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES || require('os').tmpdir();
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const MIN = 60000, J = 864e5, T0 = Date.now();
const img = (c) => `https://images1.vinted.net/banc/${c}.svg`;
const ANN = [
  { id: '4100000001', titre: 'Basket inventée blanche 42', prix: 55, photo: img('a0'), num: '12', statut: 'en_vente' },
  { id: '4100000002', titre: 'Manteau inventé gris M', prix: 80, photo: img('a1'), num: '205', statut: 'vendu', revenue: 'en_retour', venteTx: '7100' },
  { id: '4100000003', titre: 'Sac inventé cuir noir', prix: 45, photo: img('a2'), num: '206', statut: 'vente_annulee', revenue: 'vente_annulee', venteTx: '7101', horsDressing: true },
];
const V = (tx, titre, statutVinted, cmd, filtre, k) => ({ tx, conv: String(9000 + k), titre, prix: 60 + k, photo: img('a' + k), date: T0 - (k + 2) * J, etat: cmd === 'annulee' ? 'annulee' : 'a_verifier', cmd, filtre, statutVinted, num: '' });
const VENTES = [V('7100', 'Manteau inventé gris M', 'Commande livrée !', 'retour', 'retours', 1), V('7102', 'Pull inventé bleu', "Commande expédiée et en cours d'acheminement !", 'retour', 'retours', 0),
  V('7105', 'Veste inventée', "Commande non réclamée - Retournée à l'expéditeur.rice", 'retour', 'retours', 2), V('7101', 'Sac inventé cuir noir', 'Commande annulée', 'annulee', 'annulees', 2)];
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'compte_banc' }, offres: [],
  annonces: { lu: T0 - 5 * MIN, aConfirmer: false, total: 1, liste: [ANN[0]], toutes: ANN, nTous: ANN.length, statuts: { en_vente: 1, brouillon: 0, verification: 0, masque: 0, reserve: 0, vendu: 1, ferme: 0, a_confirmer: 0, en_retour: 1, vente_annulee: 1 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] },
  ventes: { lu: T0 - 10 * MIN, total: VENTES.length, liste: VENTES, comptes: { retours: 3, annulees: 1 }, revenus: [{ item: '4100000003', tx: '7101', titre: 'Sac inventé cuir noir', photo: img('a2'), num: '206', date: T0 - 4 * J }] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null, atelier: null, repubAFinir: [] };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'vendeur@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'compte_banc', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const COUL = ['d9a7b5', '8a8f96', '2b2b2b'];
const photoSvg = (u) => { const m = /a(\d)/.exec(u); const c = COUL[m ? Number(m[1]) : 0] || 'cccccc'; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#eeeeec"/><ellipse cx="100" cy="118" rx="70" ry="38" fill="#${c}"/></svg>`; };
async function ouvrir(nav, { scheme = 'dark', largeur = 1440, hauteur = 900 } = {}) {
  const ctx = await nav.newContext({ colorScheme: scheme, viewport: { width: largeur, height: hauteur }, reducedMotion: 'reduce' });
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => { const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(u) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#fff"><main style="height:2000px">…</main></body></html>' }); });
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ e, js, ui, L, teinte }) => {
    window.__envoyes = []; window.__ecrit = { vrmApparence: teinte };
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
      sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
        if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
        else if (msg.action === 'atelierVerifier') rep = { ok: true, paires: Object.fromEntries((msg.tous || msg.ids).map((id) => [id, { id, etat: 'pas-verifie', corrections: [], manque: [], raison: 'Vérifié au moment de republier.' }])), resume: { total: (msg.tous || msg.ids).length, verifiees: 0, ok: 0, corrige: 0, aCorriger: 0, absente: 0, pasVerifie: (msg.tous || msg.ids).length }, lancer: { ok: true } };
        setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({}, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { Object.assign(window.__ecrit, o); if (f) setTimeout(f, 0); return Promise.resolve(); }, remove: (k, f) => { if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener: () => {} }, session: { get: (k, f) => { if (f) setTimeout(() => f({}), 0); return Promise.resolve({}); }, set: () => Promise.resolve() } } };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L: LISTES, teinte: scheme === 'light' ? 'clair' : 'sombre' });
  await pg.waitForTimeout(300);
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); await pg.waitForTimeout(500);
  return { ctx, pg, erreurs };
}
const R = (pg, fn, arg) => pg.evaluate(({ f, a }) => { const r = document.getElementById('vrm-badge').shadowRoot; return (new Function('r', 'a', f))(r, a); }, { f: fn, a: arg });
const clic = async (pg, sel) => { const x = await R(pg, 'const b = r.querySelector(a); if (b) b.click(); return !!b;', sel); await pg.waitForTimeout(350); return x; };
const cocher = async (pg, k) => { const x = await R(pg, 'const c = r.querySelector(`[data-ann-statut="${a}"]`); if (!c) return false; c.checked = !c.checked; c.dispatchEvent(new Event("change")); return true;', k); await pg.waitForTimeout(350); return x; };
const ouvrirMenu = (pg) => R(pg, 'const d = r.querySelector("[data-ann-statut-menu]"); if (d) d.open = true; return !!d;');
const photo = async (pg, nom) => { const f = path.join(SORTIE, nom); await pg.screenshot({ path: f }); console.log('    📷 ' + f); };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const { ctx, pg, erreurs } = await ouvrir(nav, {});
    // B7 — l'Accueil propose (avant tout autre geste)
    const ac = await R(pg, 'const d = r.querySelector("[data-revenu]"); return d ? { id: d.getAttribute("data-revenu"), t: d.innerText.replace(/\\s+/g, " ").trim() } : null;');
    dit(ac && ac.id === '4100000003' && /N°206 · Sac inventé cuir noir est revenu chez toi/.test(ac.t) && /Republier/.test(ac.t) && /Plus tard/.test(ac.t), 'B7 Accueil : « N°206 · Sac inventé cuir noir est revenu chez toi · Plus tard · Republier »', JSON.stringify(ac));
    await R(pg, 'const d = r.querySelector("[data-revenu]"); if (d) d.scrollIntoView({ block: "center" }); return 1;'); await pg.waitForTimeout(150);
    await photo(pg, 'ext-retours-revenu-accueil.png');
    await clic(pg, '[data-revenu-republier]'); await pg.waitForTimeout(400);
    const at7 = await R(pg, 'return [...r.querySelectorAll("[data-atelier-lancer]")].length;');
    await photo(pg, 'ext-retours-revenu-atelier.png');
    await clic(pg, '[data-atelier-lancer]'); await pg.waitForTimeout(400);
    const env7 = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'atelierLancer'));
    const vus7 = await pg.evaluate(() => window.__ecrit.vrm_revenus_vus || null);
    dit(at7 === 1 && env7.length === 1 && JSON.stringify(env7[0].ids) === '["4100000003"]' && env7[0].confirme === true && vus7 && vus7['111:4100000003'] > 0, 'B7 « Republier » ⇒ l’atelier avec CET article seul, lancé sur SON toucher ; la proposition est écartée', JSON.stringify({ at7, env7, vus7 }));
    await pg.evaluate(() => { window.__envoyes.length = 0; });
    const ctx2 = await ouvrir(nav, {}); await clic(ctx2.pg, '[data-revenu-plus-tard]'); await ctx2.pg.waitForTimeout(300);
    const reste = await R(ctx2.pg, 'return r.querySelectorAll("[data-revenu]").length;'); const vus8 = await ctx2.pg.evaluate(() => window.__ecrit.vrm_revenus_vus || null);
    const env8 = await ctx2.pg.evaluate(() => window.__envoyes.filter((x) => /atelier/.test(x.action)).length);
    dit(reste === 0 && vus8 && vus8['111:4100000003'] > 0 && env8 === 0, 'B7 « Plus tard » ⇒ la ligne disparaît, écartée pour toujours, rien n’est envoyé', JSON.stringify({ reste, vus8, env8 }));
    await ctx2.ctx.close();
    await R(pg, 'const f = r.querySelector("[data-geste-fermer]"); if (f) f.click(); return 1;'); await pg.waitForTimeout(300);
    await clic(pg, '[data-onglet-b="annonces"]');
    await ouvrirMenu(pg); await pg.waitForTimeout(200);
    const menu = await R(pg, 'return [...r.querySelectorAll("[data-ann-statut]")].map((c) => { const l = c.closest("label"); const b = l.getBoundingClientRect(); return { k: c.getAttribute("data-ann-statut"), t: l.querySelector("span").textContent, n: l.querySelector("b").textContent, h: Math.round(b.height) }; });');
    const m = (k) => (menu || []).find((x) => x.k === k);
    dit(m('en_retour') && m('en_retour').t === 'En retour' && m('en_retour').n === '1' && m('vente_annulee') && m('vente_annulee').t === 'Vente annulée' && m('vente_annulee').n === '1', 'B1 menu Statut : « En retour 1 » et « Vente annulée 1 »', JSON.stringify(menu));
    await photo(pg, 'ext-retours-menu.png');
    await cocher(pg, 'en_retour'); await ouvrirMenu(pg);
    const l1 = await R(pg, 'return [...r.querySelectorAll("[data-annonce]")].map((b) => b.getAttribute("data-annonce") + ":" + (b.closest("li").querySelector("[data-col=statut]") || { innerText: "" }).innerText.replace(/\\s+/g, " ").trim());');
    dit(l1 && l1.length === 1 && /^4100000002:/.test(l1[0]) && /En retour/.test(l1[0]), 'B2 « En retour » : seul l’article revenu, son statut écrit « En retour »', JSON.stringify(l1));
    await cocher(pg, 'vente_annulee');
    const l2 = await R(pg, 'return [...r.querySelectorAll("[data-annonce]")].map((b) => b.getAttribute("data-annonce"));');
    dit(l2 && l2.length === 2 && l2.includes('4100000002') && l2.includes('4100000003') && !l2.includes('4100000001'), 'B3 + « Vente annulée » : les deux articles revenus, jamais l’annonce en vente', JSON.stringify(l2));
    await R(pg, 'const d = r.querySelector("[data-ann-statut-menu]"); if (d) d.open = false; return 1;');
    await pg.waitForTimeout(150);
    await photo(pg, 'ext-retours-annonces.png');
    await R(pg, 'const c = r.querySelector("[data-ann-tout]"); if (c) { c.checked = true; c.dispatchEvent(new Event("change")); } return !!c;'); await pg.waitForTimeout(350);
    const g = await clic(pg, '[data-ann-geste="republier"]'); await pg.waitForTimeout(500);
    await photo(pg, 'ext-retours-atelier.png');
    const lance = await clic(pg, '[data-atelier-lancer]'); await pg.waitForTimeout(400);
    const env = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'atelierLancer'));
    dit(g && lance && env.length === 1 && env[0].ids.length === 2 && JSON.stringify(env[0].ids.slice().sort()) === JSON.stringify(['4100000002', '4100000003']) && env[0].confirme === true, 'B4 Republier ⇒ l’atelier ; « Lancer » envoie CES deux articles, confirmé (sa série, son toucher)', JSON.stringify({ g, lance, env }));
    // Ventes → Retours
    await clic(pg, '[data-onglet-b="ventes"]');
    await clic(pg, '[data-ven-filtre="retours"]');
    const cartes = await R(pg, 'return [...r.querySelectorAll("[data-ventes-cas=retours] [data-vente]")].map((c) => ({ tx: c.getAttribute("data-vente"), dit: c.getAttribute("data-ven-etat-dit"), t: c.innerText.replace(/\\s+/g, " ").trim() }));');
    const c = (tx) => (cartes || []).find((x) => x.tx === tx) || { t: '' };
    dit(cartes && cartes.length === 3, 'B5 Retours : 3 cartes', JSON.stringify(cartes));
    dit(/Retour demandé/.test(c('7100').t) && /Vinted affiche encore : Commande livrée !/.test(c('7100').t) && /Retour demandé/.test(c('7102').t), 'B5 « Commande livrée ! » / « Commande expédiée… » ⇒ « Retour demandé », le texte de Vinted en sous-titre', JSON.stringify([c('7100'), c('7102')]));
    dit(!/Retour demandé/.test(c('7105').t) && /Retournée à l'expéditeur/.test(c('7105').t), 'B5 la vraie « Retournée à l’expéditeur » reste telle quelle', JSON.stringify(c('7105')));
    await photo(pg, 'ext-retours-ventes.png');
    dit(!erreurs.length, 'B6 aucune erreur de page', JSON.stringify(erreurs));
    dit(menu && menu.filter((x) => /en_retour|vente_annulee/.test(x.k)).every((x) => x.h >= 44 || x.h === 0), 'B6 rangées du menu ≥ 44 px', JSON.stringify(menu));
    await ctx.close();
    const cl = await ouvrir(nav, { scheme: 'light' }); await clic(cl.pg, '[data-onglet-b="ventes"]'); await clic(cl.pg, '[data-ven-filtre="retours"]'); await photo(cl.pg, 'ext-retours-ventes-clair.png'); await cl.ctx.close();
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ ext-retours-repub : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ext-retours-repub : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
