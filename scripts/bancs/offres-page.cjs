require('./_porte-banc.cjs');
// (20 déc.) Banc de la PAGE DES OFFRES (src/abonnement/PageOffres.jsx) — Julien : « c'est pas mal, applique » (direction A).
// Ce qu'il juge (data-* et nombres rendus, jamais un libellé) :
//   · sans abonnement : Pro choisi par défaut, deux cartes au prix des règles (25 € / 20 €), 4 points chacune, achats illimités dits ;
//   · AUCUNE case des CGV sur la page : elles sont dans la feuille de paiement, décochées, et le bouton payer y reste éteint ;
//   · Solo : la plateforme se choisit (4 tuiles), rien ne continue avant ; Annuel = 10 mois (200 €) ;
//   · le paiement part avec l'offre, la plateforme et la formule choisies, cgv + accès immédiat ;
//   · le bouton collé en bas ne recouvre JAMAIS la dernière carte au bout du défilement (390 et 1512) ;
//   · l'abonné change d'offre par la même feuille (cases décochées), la porte « abonnement obligatoire » montre la même page ;
//   · aucun débordement horizontal, aucune erreur de page. Captures : BANC_CAPTURES (défaut /tmp/offres-captures).
// Rouge sur main (avant le 20 déc.) : pas de [data-continuer] ni de feuille [data-of-paiement].
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'offres-captures');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const J = 864e5;
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
let EX = null;
async function exemple() {
  if (EX) return EX;
  const d = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleDonnees.js'));
  const b = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleBase.js'));
  const jeu = d.jeuExemple(Date.now());
  // Quatre ventes inventées de plus sur le compte 222 (une liste de 5, pour juger l'extrait).
  const l222 = jeu.lignes.find((l) => l.id === 'harvest_222_orders_sold');
  const mod = l222.data.payload.my_orders[0];
  for (let i = 1; i <= 4; i++) l222.data.payload.my_orders.push({ ...mod, transaction_id: 62005 + i * 11, title: `Paire inventée ${i} taille 4${i}`, date: new Date(Date.now() - i * J).toISOString(), status: i === 1 ? 'Bordereau envoyé au vendeur' : 'Commande finalisée', transaction_user_status: i === 1 ? 'needs_action' : 'completed' });
  // (9 nov., soir) La configuration de départ déjà faite : sinon son plein écran (src/configurationDepart.js)
  // couvre la coque et arrête les clics (3 rouges venus de main, pas de l'offre).
  const main = jeu.lignes.find((x) => x.id === 'main'); main.data = { ...main.data, vrm_configuration: { etat: 'fait', at: new Date(Date.now() - J).toISOString(), statut: null, version: 1 } };
  EX = { uid: d.UID_EXEMPLE, servir: b.servirTable, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  return EX;
}
async function ouvrir(nav, { abo, tab = 'ventes', largeur = 1512, sombre = false, vue = 'abonnement' }) {
  const ex = await exemple();
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: ex.uid, email: 'vendeuse@exemple.test' } };
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, vue, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); if (vue) localStorage.setItem('vrm_reglages_vue', vue); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {} }, { s: SESSION, vue, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/\/(auth|rest)\/v1\/|\/api\//.test(r.request().url()) ? r.fallback() : r.abort()));   // aucun hôte réel (garde réseau)
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
    const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
  });
  const etat = { abo: JSON.parse(JSON.stringify(abo)) }, appels = [];
  await pg.route(/checkout\.stripe\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>stripe</body></html>' }));
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(etat.abo) });
    if (/mode=compte-vendeur/.test(u)) {
      const c = JSON.parse(r.request().postData() || '{}'); appels.push({ mode: 'compte-vendeur', m, plateforme: c.plateforme });
      const pf = PF(String(c.plateforme));
      etat.abo = { ...etat.abo, plateformeSolo: pf };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plateformeSolo: pf }) });
    }
    if (/mode=checkout/.test(u)) { appels.push({ mode: 'checkout', corps: r.request().postData() || '' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/cs_banc' }) }); }
    if (/mode=changer-plan/.test(u)) { appels.push({ mode: 'changer-plan', m, corps: r.request().postData() || '' }); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"plan":"pro"}' }); }
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"carte":null,"factures":[]}' });
    if (/mode=parrainage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"installe":true,"ouvert":false}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(4500);
  return { ctx, pg, erreurs, appels, etat };
}

const PF = (id, le = null) => ({ id, le, prochainChangement: le ? new Date(Date.parse(le) + 30 * J).toISOString() : null });
const SANS = { ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: false, prix: { montant: 20, devise: 'eur', intervalle: 'month' }, prixConforme: true, statut: null, plan: null, plateformeSolo: null,
  offres: { solo: { texte: '20,00 € / mois', ouvert: true, annuel: { ouvert: true, texte: '200,00 € / an', moisOfferts: 2 } }, pro: { ouvert: true, texte: '25,00 € / mois', annuel: { ouvert: true, texte: '250,00 € / an', moisOfferts: 2 } } } };
const ACTIF_SOLO = { ...SANS, statut: 'active', plan: 'solo', plateformeSolo: PF('vinted'), finPeriode: new Date(Date.now() + 20 * J).toISOString(), annuleFinPeriode: false, prixAbonnement: { montant: 20, devise: 'eur', intervalle: 'month', texte: '20,00 € / mois' }, peutGerer: true };
const PORTE = { ...SANS, obligatoire: true, acces: false };
const VUES = (process.env.VUES || '390-sombre,390-clair,1512-sombre').split(',');

let ok = 0, ko = 0;
const dit = (v, quoi, detail = '') => { if (v) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (detail ? '  — ' + String(detail).slice(0, 300) : '')); } };
const clic = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
const attendre = (pg, sel, t = 15000) => pg.waitForSelector(sel, { timeout: t }).then(() => true).catch(() => false);
// Le bouton collé en bas recouvre-t-il quelque chose ? Au bout du défilement, le bas du dernier point de la dernière carte
// (et de ce qui suit les cartes) doit être AU-DESSUS du haut de la barre d'action.
const recouvre = (pg) => pg.evaluate(async () => {
  const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY));
  for (const e of sc) e.scrollTop = e.scrollHeight;
  window.scrollTo(0, document.documentElement.scrollHeight);
  await new Promise((r) => setTimeout(r, 600));
  const barre = document.querySelector('[data-of-action]'); if (!barre) return { pasDeBarre: true };
  const haut = barre.getBoundingClientRect().top;
  const cartes = [...document.querySelectorAll('[data-offre]')];
  const derniers = cartes.map((c) => { const li = [...c.querySelectorAll('li')].pop(); return li ? li.getBoundingClientRect().bottom : c.getBoundingClientRect().bottom; });
  const bas = Math.max(...derniers.concat(cartes.map((c) => c.getBoundingClientRect().bottom)));
  return { haut: Math.round(haut), bas: Math.round(bas), marge: Math.round(haut - bas) };
});

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const v of VUES) {
      const [l, t] = v.split('-'); const largeur = +l, sombre = t === 'sombre';
      console.log(`\n── Sans abonnement · ${v}`);
      const { ctx, pg, erreurs, appels } = await ouvrir(nav, { abo: SANS, tab: 'settings', largeur, sombre });
      const vu = await attendre(pg, '[data-offres] [data-continuer]');
      dit(vu, 'la page des offres est montée, avec son bouton « Choisir »');
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-1.png`) });
      const e1 = await pg.evaluate(() => {
        const c = (k) => document.querySelector(`[data-offre="${k}"]`);
        const prix = (k) => { const p = c(k) && c(k).querySelector('[data-prix-centimes]'); return p ? +p.getAttribute('data-prix-centimes') : null; };
        return { pro: !!c('pro'), solo: !!c('solo'), proChoisie: !!(c('pro') && c('pro').hasAttribute('data-offre-choisie')), soloChoisie: !!(c('solo') && c('solo').hasAttribute('data-offre-choisie')),
          prixPro: prix('pro'), prixSolo: prix('solo'), points: ['pro', 'solo'].map((k) => c(k) ? c(k).querySelectorAll('li').length : 0),
          achats: ['pro', 'solo'].every((k) => c(k) && c(k).querySelector('[data-achats-illimites]')),
          casesSurPage: document.querySelectorAll('[data-offres] [data-case-cgv]').length + document.querySelectorAll('[data-of-paiement]').length,
          continuer: !!document.querySelector('[data-continuer]:not([disabled])'), deborde: document.documentElement.scrollWidth - window.innerWidth };
      });
      dit(e1.pro && e1.solo && e1.proChoisie && !e1.soloChoisie, 'deux offres, Pro choisie par défaut', JSON.stringify(e1));
      dit(e1.prixPro === 2500 && e1.prixSolo === 2000, 'les prix sont ceux des règles : Pro 25 €, Solo 20 € par mois', JSON.stringify(e1));
      dit(e1.points[0] >= 3 && e1.points[0] <= 4 && e1.points[1] >= 3 && e1.points[1] <= 4 && e1.achats, '3 à 4 points par offre, achats illimités dits dans les deux', JSON.stringify(e1.points));
      dit(e1.casesSurPage === 0, 'aucune case des CGV sur la page (elles sont dans la feuille de paiement)', e1.casesSurPage);
      dit(e1.continuer, 'Pro : on peut continuer tout de suite');
      dit(e1.deborde <= 0, 'aucun débordement horizontal', e1.deborde);
      const r1 = await recouvre(pg);
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-bas.png`) });
      dit(!r1.pasDeBarre && r1.marge >= 8, 'au bout du défilement, le bouton collé ne recouvre pas la dernière carte (≥ 8 px d\'air)', JSON.stringify(r1));
      // Solo : la plateforme se choisit d'abord
      await clic(pg, '[data-offre="solo"]'); await pg.waitForTimeout(500);
      const e2 = await pg.evaluate(() => ({ tuiles: document.querySelectorAll('[data-plateformes] [data-plateforme]').length, bloque: !!document.querySelector('[data-continuer][disabled]') }));
      dit(e2.tuiles === 4 && e2.bloque, 'Solo : 4 plateformes à choisir, rien ne continue avant', JSON.stringify(e2));
      await clic(pg, '[data-plateforme="leboncoin"]'); await clic(pg, '[data-formule="annuel"]'); await pg.waitForTimeout(900);
      const e3 = await pg.evaluate(() => { const p = document.querySelector('[data-offre="solo"] [data-prix-centimes]'); return { prix: p ? +p.getAttribute('data-prix-centimes') : null, coche: !!document.querySelector('[data-plateforme="leboncoin"][aria-checked="true"]'), libre: !!document.querySelector('[data-continuer]:not([disabled])') }; });
      dit(e3.prix === 20000 && e3.coche && e3.libre, 'Solo Leboncoin en annuel : 200 € (10 mois), on peut continuer', JSON.stringify(e3));
      const r2 = await recouvre(pg);
      dit(!r2.pasDeBarre && r2.marge >= 8, 'avec les tuiles ouvertes, le bouton collé ne recouvre toujours rien', JSON.stringify(r2));
      await pg.evaluate(() => { const o = document.querySelector('[data-offre="solo"]'); if (o) o.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-2-solo.png`) });
      // La feuille de paiement
      await clic(pg, '[data-continuer]'); await pg.waitForTimeout(900);
      const e4 = await pg.evaluate(() => { const f = document.querySelector('[data-of-paiement]'); return f ? { cases: f.querySelectorAll('[data-case-cgv] input:checked, [data-case-acces-immediat] input:checked').length, total: f.querySelectorAll('input[type="checkbox"]').length, eteint: !!f.querySelector('[data-sabonner][disabled]') } : null; });
      dit(e4 && e4.total >= 2 && e4.cases === 0 && e4.eteint, 'la feuille de paiement : les deux cases décochées, « Payer » éteint', JSON.stringify(e4));
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-3-paiement.png`) });
      await clic(pg, '[data-of-paiement] [data-sabonner]'); await pg.waitForTimeout(400);
      dit(!appels.some((a) => a.mode === 'checkout'), 'sans les cases, aucune demande de paiement ne part');
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(0).check();
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(1).check();
      await clic(pg, '[data-of-paiement] [data-sabonner]');
      await pg.waitForTimeout(1500);
      const ch = appels.find((a) => a.mode === 'checkout'); let c = {}; try { c = JSON.parse(ch.corps); } catch (_) {}
      dit(!!ch && c.cgv === true && c.accesImmediat === true && c.plan === 'solo' && c.plateforme === 'leboncoin' && c.intervalle === 'annuel', 'le paiement part avec Solo, Leboncoin, annuel, cgv et accès immédiat', ch && ch.corps);
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    }
    for (const v of VUES) {
      const [l, t] = v.split('-'); const largeur = +l, sombre = t === 'sombre';
      console.log(`\n── Abonné Solo qui passe à Pro · ${v}`);
      const { ctx, pg, erreurs, appels } = await ouvrir(nav, { abo: ACTIF_SOLO, tab: 'settings', largeur, sombre });
      const vu = await attendre(pg, '[data-offres] [data-offre-actuelle]');
      dit(vu, 'l’abonné voit les offres, la sienne marquée');
      await pg.waitForTimeout(1200);
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-abonne.png`) });
      const a1 = await pg.evaluate(() => ({ actuelle: (document.querySelector('[data-offre-actuelle]') || {}).getAttribute ? document.querySelector('[data-offre-actuelle]').getAttribute('data-offre') : null, site: !!document.querySelector('[data-plateforme="vinted"][aria-checked="true"]'), cases: document.querySelectorAll('[data-offres] [data-case-cgv]').length, deborde: document.documentElement.scrollWidth - window.innerWidth }));
      dit(a1.actuelle === 'solo' && a1.site && a1.cases === 0 && a1.deborde <= 0, 'Solo marquée, Vinted cochée, aucune case sur la page, rien ne déborde', JSON.stringify(a1));
      await clic(pg, '[data-passer-pro]'); await pg.waitForTimeout(800);
      const a2 = await pg.evaluate(() => { const f = document.querySelector('[data-of-paiement]'); return f ? { coches: f.querySelectorAll('input:checked').length, eteint: !!f.querySelector('[data-confirmer-offre][disabled]') } : null; });
      dit(a2 && a2.coches === 0 && a2.eteint, 'passer à Pro ouvre la feuille : cases décochées, bouton éteint', JSON.stringify(a2));
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-abonne-feuille.png`) });
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(0).check();
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(1).check();
      await clic(pg, '[data-confirmer-offre]'); await pg.waitForTimeout(1500);
      const cp = appels.find((a) => a.mode === 'changer-plan'); let c = {}; try { c = JSON.parse(cp.corps); } catch (_) {}
      dit(!!cp && c.plan === 'pro' && c.cgv === true && c.accesImmediat === true, 'le changement part : Pro, cgv et accès immédiat', cp && cp.corps);
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    }
    for (const v of VUES) {
      const [l, t] = v.split('-'); const largeur = +l, sombre = t === 'sombre';
      console.log(`\n── La porte « abonnement obligatoire » · ${v}`);
      const { ctx, pg, erreurs, appels } = await ouvrir(nav, { abo: PORTE, tab: 'journee', largeur, sombre });
      const vu = await attendre(pg, '[data-abonnement-requis] [data-offres] [data-continuer]');
      dit(vu, 'la porte montre la page des offres');
      await pg.waitForTimeout(1200);
      await pg.screenshot({ path: path.join(CAPTURES, `${v}-porte.png`) });
      const p1 = await pg.evaluate(() => ({ pro: !!document.querySelector('[data-offre="pro"][data-offre-choisie]'), cases: document.querySelectorAll('[data-abonnement-requis] [data-case-cgv]').length, gratuit: !!document.querySelector('[data-of-gratuit]'), deborde: document.documentElement.scrollWidth - window.innerWidth }));
      dit(p1.pro && p1.cases === 0 && !p1.gratuit && p1.deborde <= 0, 'Pro par défaut, aucune case hors de la feuille, pas de bandeau « gratuit », rien ne déborde', JSON.stringify(p1));
      const r = await recouvre(pg);
      dit(!r.pasDeBarre && r.marge >= 8, 'porte : le bouton collé ne recouvre pas la dernière carte', JSON.stringify(r));
      await clic(pg, '[data-continuer]'); await pg.waitForTimeout(800);
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(0).check();
      await pg.locator('[data-of-paiement] input[type="checkbox"]').nth(1).check();
      await clic(pg, '[data-of-paiement] [data-sabonner]'); await pg.waitForTimeout(1500);
      const ch = appels.find((a) => a.mode === 'checkout'); let c = {}; try { c = JSON.parse(ch.corps); } catch (_) {}
      dit(!!ch && c.plan === 'pro' && c.cgv === true && c.accesImmediat === true && !c.plateforme, 'porte : le paiement part avec Pro, cgv et accès immédiat', ch && ch.corps);
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 200)); }
  finally {
    await nav.close(); srv.close();
    console.log(ko ? `\n❌ offres-page : ${ko} rouge(s), ${ok} vert(s) — captures ${CAPTURES}` : `\n✅ offres-page : ${ok} verts, 0 rouge — captures ${CAPTURES}`);
    process.exit(ko ? 1 : 0);
  }
})();
