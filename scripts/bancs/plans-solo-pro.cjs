require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES OFFRES » — ⚠️ 20 déc. 2026 (Julien : « le gratuit c'est bien ; 15 € une
//  plateforme au choix ; 20 € toutes les plateformes » ; l'Extension 10 € sur Vinted) —
//  remplace Solo 20 € / Pro 25 € du 19 déc. Rendu réel (dist/), données du mode exemple
//  (comptes Vinted 111 et 222, inventés) + quatre ventes inventées sur 222 ; faux serveur :
//    · Toutes (`pro`) et Une plateforme Vinted : toutes les ventes Vinted, aucun aperçu ;
//    · Une plateforme Leboncoin : AUCUNE vente Vinted dans la liste ; ses ventes Vinted en
//      aperçu — 3 nettes par compte, la suite floutée, `inert`, « Passer à… » ;
//    · Une plateforme sans choix : rien bridé, la coque demande ; la feuille « Quelle
//      plateforme ? » (rien coché ni envoyé avant SON clic), puis la liste suit ;
//    · Paramètres → Abonnement : trois cartes, 10,00 €, 15,00 €, 20,00 € ; sans abonnement,
//      la ligne du Gratuit, l'essai de 3 jours sans carte, les places de lancement ;
//      au Gratuit, les quotas « 3/5 ce mois-ci » tels que le serveur les a comptés ;
//    · l'aperçu (21 déc., Julien : « tout sera flouté » ; « même 10 euros, il n'y a pas les ventes ») : le Gratuit
//      ET l'Extension voient VRM en aperçu, Aujourd'hui compris (carte, flou) ; l'Extension avec SA carte, Annonces
//      comprises ; Paramètres reste net ; un ANCIEN abonné garde nettes les
//      ventes d'avant la fin de sa période payée, celles d'après sont floutées ;
//    · 390 px tactile et 1512 px, clair et sombre : rien ne déborde.
//  Captures : BANC_CAPTURES (défaut : dossier temporaire).
//  `BANC_MUTATION=horsplan` : la règle `venteHorsPlan` neutralisée dans le code
//  servi ⇒ le banc DOIT être rouge.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4547;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-plans-solo-pro');
const MUTATION = process.env.BANC_MUTATION || '';
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const J = 864e5;
const PRIX = { montant: 15, devise: 'eur', intervalle: 'month' };
const ABO = { montant: 15, devise: 'eur', intervalle: 'month', texte: '15,00 € / mois' };
const OFFRES = { extension: { texte: '10,00 € / mois', ouvert: true }, solo: { texte: '15,00 € / mois', ouvert: true }, pro: { ouvert: true, texte: '20,00 € / mois' } };
const base = { ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: false, prix: PRIX, prixConforme: true, prixStripe: null, statut: 'active', finPeriode: new Date(Date.now() + 20 * J).toISOString(), annuleFinPeriode: false, prixAbonnement: ABO, offres: OFFRES };
const PF = (id, le = null) => ({ id, le, prochainChangement: le ? new Date(Date.parse(le) + 30 * J).toISOString() : null });
const ETATS = {
  pro: { ...base, plan: 'pro', plateformeSolo: null },
  soloVinted: { ...base, plan: 'solo', plateformeSolo: PF('vinted') },
  soloLbc: { ...base, plan: 'solo', plateformeSolo: PF('leboncoin', new Date(Date.now() - 2 * J).toISOString()) },
  soloSansChoix: { ...base, plan: 'solo', plateformeSolo: null },
  sans: { ...base, statut: null, plan: null, plateformeSolo: null, finPeriode: null, prixAbonnement: null, essai: null, essaiDispo: true, lancement: { places: 100, restantes: 37, pourcent: 10 } },
  // Le Gratuit (abonnement exigé, jamais payé) : quotas comptés par le serveur.
  gratuit: { ...base, obligatoire: true, acces: false, lecture: true, statut: null, plan: 'gratuit', plateformeSolo: null, finPeriode: null, prixAbonnement: null, essai: null, essaiDispo: true,
    lancement: { places: 100, restantes: 37, pourcent: 10 }, finAncien: null,
    quotas: { republication: { utilise: 3, plafond: 5, periode: 'mois' }, offre: { utilise: 2, plafond: 2, periode: 'jour' }, favori: { utilise: null, plafond: 10, periode: 'semaine' } } },
  extension: { ...base, acces: false, lecture: true, obligatoire: true, plan: 'extension', statut: 'active', plateformeSolo: null, prixAbonnement: { montant: 10, devise: 'eur', intervalle: 'month', texte: '10,00 € / mois' } },
};
// Un ANCIEN abonné (revenu au Gratuit) : la fin de sa période payée, il y a 2 jours et demi.
const FIN_ANCIEN = new Date(Date.now() - 2.5 * J).toISOString();
ETATS.ancien = { ...ETATS.gratuit, finAncien: FIN_ANCIEN, essaiDispo: false };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 160)); } };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  let corps = fs.readFileSync(p);
  // La mutation : `venteHorsPlan` ne dit plus jamais « hors offre ».
  if (MUTATION === 'horsplan' && /\.js$/.test(p)) {
    const t = corps.toString('utf8');
    const m = t.replace(/(\w+)\.plateforme===["']vinted["']\)return!1;/g, "$1.plateforme===null)return!1;").replace(/\|\|(\w+)\.plateforme===["']vinted["']\)return!1/g, ")return!1");
    if (m !== t) corps = Buffer.from(m, 'utf8');
  }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(corps);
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
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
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
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(etat.abo) });
    if (/mode=compte-vendeur/.test(u)) {
      const c = JSON.parse(r.request().postData() || '{}'); appels.push({ mode: 'compte-vendeur', m, plateforme: c.plateforme });
      const pf = PF(String(c.plateforme));
      etat.abo = { ...etat.abo, plateformeSolo: pf };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plateformeSolo: pf }) });
    }
    if (/mode=changer-plan/.test(u)) { appels.push({ mode: 'changer-plan', m }); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"plan":"pro"}' }); }
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"carte":null,"factures":[]}' });
    if (/mode=parrainage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"installe":true,"ouvert":false}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(4500);
  return { ctx, pg, erreurs, appels, etat };
}
const lireVentes = (pg) => pg.evaluate(() => {
  // La liste « Tous » de l'écran Ventes (une rangée par vente, `data-toutes-id` = son n°).
  const rows = [...document.querySelectorAll('[data-toutes-vente="vinted"][data-toutes-id]')].map((e) => e.getAttribute('data-toutes-id'));
  const h = document.querySelector('[data-ventes-hors-plan]');
  const blocs = h ? [...h.querySelectorAll('[data-hors-plan-compte]')] : [];
  const bloc = blocs.find((b) => b.getAttribute('data-hors-plan-compte') === '222') || blocs[0] || null;
  const lignes = bloc ? [...bloc.querySelectorAll('.vrm-plan-ligne')] : [];
  const fl = lignes.filter((l) => l.hasAttribute('data-apercu-floute'));
  const s = fl[0] ? getComputedStyle(fl[0]) : null;
  return {
    rows, hors: !!h, comptes: blocs.map((b) => b.getAttribute('data-hors-plan-compte')).sort().join(','), compte: bloc && bloc.getAttribute('data-hors-plan-compte'), n: bloc && bloc.getAttribute('data-hors-plan-n'), aEnvoyer: bloc && bloc.getAttribute('data-hors-plan-a-envoyer'),
    nettes: lignes.slice(0, 3).filter((l) => !l.hasAttribute('data-apercu-floute')).length, floutees: fl.length,
    inertes: fl.every((l) => l.hasAttribute('inert') && l.getAttribute('aria-hidden') === 'true'), flou: s ? s.filter : '',
    pro: !!(bloc && bloc.querySelector('[data-passer-pro]')), phrase: bloc ? bloc.innerText.slice(0, 800) : '',
    bandeau: !!document.querySelector('[data-bandeau-compte-vendeur]'),
    deborde: document.documentElement.scrollWidth - window.innerWidth,
    regle: Object.keys(localStorage).filter((k) => /^vrm_plan_regle_/.test(k)).map((k) => localStorage.getItem(k)).join('|'),
    lignesV: document.querySelectorAll('[data-toutes-vente], [data-vente-tx], tr[data-tx]').length,
  };
});
const capture = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: false }).catch(() => {});

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    if (MUTATION) console.log(`\n⚠️  MUTATION « ${MUTATION} » : ce banc DOIT être rouge`);
    console.log('\n── Ventes : Pro, Solo Vinted, Solo Leboncoin');
    let toutes = [];
    await essaie('pro', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.pro });
      await pg.waitForSelector('[data-toutes-vente="vinted"]', { timeout: 15000 }).catch(() => {});
      const v = await lireVentes(pg); toutes = v.rows;
      dit(v.rows.length >= 8 && !v.hors && erreurs.length === 0, 'Pro : les ventes de TOUS les comptes dans la liste, aucun aperçu', `${v.rows.length} ventes · ${erreurs.join('|')}`);
      await ctx.close();
    });
    await essaie('solo vinted', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.soloVinted });
      await pg.waitForSelector('[data-toutes-vente="vinted"]', { timeout: 15000 }).catch(() => {});
      const v = await lireVentes(pg);
      dit(v.rows.length === toutes.length && !v.hors && erreurs.length === 0, 'Solo Vinted : TOUS ses comptes Vinted (111 et 222) dans la liste, aucun aperçu', `${v.rows.length}/${toutes.length}`);
      await ctx.close();
    });
    for (const [largeur, sombre] of [[1512, false], [390, true]]) {
      await essaie(`solo lbc ${largeur}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.soloLbc, largeur, sombre });
        // La case « Toutes » (la case « À envoyer » garde chaque colis à envoyer, hors offre compris : un colis n'est jamais caché).
        await pg.locator('button, [role="tab"], [role="button"]').filter({ hasText: /^\s*Toutes(\s*\d+)?\s*$/ }).first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const v = await lireVentes(pg);
        const nom = `${largeur}${sombre ? ' sombre' : ''}`;
        dit(v.rows.length === 0 && erreurs.length === 0, `Solo Leboncoin ${nom} : aucune vente Vinted dans la liste (hors offre)`, `${v.rows.join(',')} · ${erreurs.join('|')} · règle ${v.regle} · ${v.lignesV}`);
        dit(v.hors && v.comptes === '111,222' && v.n === '5', '  ses ventes Vinted : en aperçu, par compte (111, 222), comptées', JSON.stringify({ c: v.comptes, n: v.n }));
        dit(v.nettes === 3 && v.floutees === 2 && v.inertes && /blur/.test(v.flou), '  extrait : 3 nettes, la suite floutée, `inert` + `aria-hidden`', JSON.stringify({ nettes: v.nettes, fl: v.floutees, inertes: v.inertes, flou: v.flou }));
        dit(v.pro, '  « Passer à Pro pour les gérer »', v.phrase.replace(/\n/g, ' · ').slice(0, 200));
        dit(v.deborde <= 0, '  rien ne déborde', String(v.deborde));
        await pg.locator('[data-ventes-hors-plan]').scrollIntoViewIfNeeded().catch(() => {});
        await capture(pg, `solo-leboncoin-ventes-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      });
    }

    console.log('\n── Solo sans plateforme : la feuille « Quelle plateforme ? »');
    await essaie('sans choix', async () => {
      const { ctx, pg, appels } = await ouvrir(nav, { abo: ETATS.soloSansChoix, largeur: 390 });
      let v = await lireVentes(pg);
      dit(v.bandeau && !v.hors && v.rows.length === toutes.length, 'rien n’est bridé avant SON choix ; la coque demande de choisir', JSON.stringify({ bandeau: v.bandeau, hors: v.hors, rows: v.rows.length, toutes: toutes.length }));
      await pg.locator('[data-bandeau-compte-vendeur] button').first().click(); await pg.waitForTimeout(600);
      const f = await pg.evaluate(() => { const d = document.querySelector('[data-quelle-plateforme]'); return d ? { pfs: [...d.querySelectorAll('[data-plateforme]')].map((b) => b.getAttribute('data-plateforme')), coches: d.querySelectorAll('[aria-checked="true"]').length, valide: (() => { const b = d.querySelector('[data-valider-plateforme]'); return !!b && !b.disabled && b.getAttribute('aria-disabled') !== 'true'; })() } : null; });
      dit(f && f.pfs.join(',') === 'vinted,leboncoin,ebay,vestiaire' && f.coches === 0 && !f.valide && appels.length === 0, 'feuille : les quatre plateformes, rien coché ni envoyé', JSON.stringify(f));
      await capture(pg, 'quelle-plateforme-390');
      await pg.locator('[data-quelle-plateforme] [data-plateforme="leboncoin"]').click(); await pg.locator('[data-valider-plateforme]').click(); await pg.waitForTimeout(3500);
      v = await lireVentes(pg);
      dit(appels.length === 1 && appels[0].plateforme === 'leboncoin' && v.rows.length === 0 && v.hors, 'son clic (Leboncoin) : envoyé une fois, la liste suit (Vinted en aperçu)', JSON.stringify({ appels, rows: v.rows.length }));
      await ctx.close();
    });

    console.log('\n── Paramètres → Abonnement : trois cartes, 10 €, 15 €, 20 €');
    const cas = [];
    for (const etat of ['soloVinted', 'sans', 'gratuit', 'extension']) for (const largeur of [390, 1512]) for (const sombre of [false, true]) cas.push([etat, largeur, sombre]);
    for (const [etat, largeur, sombre] of cas) {
      await essaie(`offres ${etat} ${largeur}${sombre ? ' sombre' : ''}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS[etat], tab: 'settings', largeur, sombre });
        await pg.waitForSelector('[data-offres]', { timeout: 12000 }).catch(() => {});
        // (20 déc., vitrine) Les quotas du Gratuit sont sous « Pourquoi ? » de la rangée Gratuit : on l'ouvre pour les lire.
        if (etat === 'gratuit') { await pg.locator('[data-gratuit-pourquoi]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(300); }
        const o = await pg.evaluate(() => {
          const g = document.querySelector('[data-offres]'); if (!g) return null;
          const c = (k) => g.querySelector(`[data-offre="${k}"]`);
          const px = (k) => c(k) && c(k).querySelector('[data-prix-centimes]').getAttribute('data-prix-centimes');
          const rs = [c('extension'), c('solo'), c('pro')].map((e) => e && e.getBoundingClientRect());
          const q = [...document.querySelectorAll('[data-quotas-gratuit] [data-quota]')].map((e) => ({ a: e.getAttribute('data-quota'), u: e.getAttribute('data-quota-utilise'), plein: e.hasAttribute('data-quota-plein'), t: e.innerText.replace(/\s+/g, ' ') }));
          return { plan: g.getAttribute('data-plan'), ext: px('extension'), solo: px('solo'), pro: px('pro'),
            textes: ['extension', 'solo', 'pro'].map((k) => c(k) && c(k).innerText).join(' | '), pfs: g.querySelectorAll('[data-plateforme]').length, coche: (g.querySelector('[data-plateforme][aria-checked="true"]') || {}).dataset,
            ton: (g.querySelector('[data-offre-actuelle]') || {}).dataset,
            // Les trois cartes : chacune entière dans la zone, aucune ne chevauche l'autre (côte à côte ou l'une sous l'autre).
            range: rs.every(Boolean) && rs.every((r) => r.width >= 200 && r.right <= g.getBoundingClientRect().right + 1) && rs.every((r, i) => rs.every((q, k) => k === i || r.bottom <= q.top + 1 || q.bottom <= r.top + 1 || r.right <= q.left + 1 || q.right <= r.left + 1)),
            deborde: document.documentElement.scrollWidth - window.innerWidth, achats: !!g.querySelector('[data-achats-illimites]'),
            gratuite: !!document.querySelector('[data-offre-gratuite]'), essai: !!document.querySelector('[data-essai-sans-carte]'), essaiPhrase: (document.querySelector('[data-essai-phrase]') || {}).innerText || '',
            places: (document.querySelector('[data-places-lancement]') || { getAttribute: () => null }).getAttribute('data-places-lancement'), q,
            // (20 déc., vitrine — « c'est immense ») La densité : chaque rangée d'offre ≤ 84 px (sans son corps), le prix ≤ 22 px,
            // la liste des quatre offres tient sur un écran de téléphone ; la valeur d'abord ; UN seul bouton plein.
            hRangees: [...g.querySelectorAll('[data-offre], [data-offre-gratuite]')].map((e) => { const corps = e.querySelector('.vrm-plan-offre-corps'); return Math.round(e.getBoundingClientRect().height - (corps ? corps.getBoundingClientRect().height + 10 : 0)); }),
            taillePrix: Math.max(...[...g.querySelectorAll('.vrm-plan-montant')].map((e) => parseFloat(getComputedStyle(e).fontSize) || 99)),
            hListe: Math.round(g.getBoundingClientRect().height), largeurListe: Math.round(g.getBoundingClientRect().width),
            heros: !!document.querySelector('[data-vitrine-heros]'), atouts: document.querySelectorAll('[data-vitrine-heros] [data-atout]').length,
            pleins: [...document.querySelectorAll('[data-abonnement] [data-vrm-variante="primaire"]')].filter((b) => b.getClientRects().length).length,
            reco: (g.querySelector('[data-plus-choisi]') || { closest: () => null }).closest('[data-offre]')?.getAttribute('data-offre') || null,
            libre: (document.querySelector('[data-essai-phrase="libre"]') || {}).innerText || '',
            boutonEssai: (document.querySelector('[data-essai-sans-carte]') || {}).innerText || '' };
        });
        const nom = `${etat} ${largeur}${sombre ? ' sombre' : ''}`;
        dit(o && o.ext === '1000' && o.solo === '1500' && o.pro === '2000' && /10(,00)?\s€/.test(o.textes) && /15(,00)?\s€/.test(o.textes) && /20(,00)?\s€/.test(o.textes) && erreurs.length === 0,
          `${nom} : Extension 10 € · Une plateforme 15 € · Toutes 20 €`, JSON.stringify(o && { e: o.ext, s: o.solo, p: o.pro, err: erreurs.join('|') }));
        if (etat === 'soloVinted') dit(o && o.ton && o.ton.offre === 'solo' && o.coche && o.coche.plateforme === 'vinted', '  « ton offre » sur Une plateforme, Vinted coché', JSON.stringify(o && { ton: o.ton, coche: o.coche }));
        else if (etat === 'extension') dit(o && o.ton && o.ton.offre === 'extension' && !o.gratuite && !o.essai, '  « ton offre » sur Extension ; ni ligne du Gratuit ni essai', JSON.stringify(o && { ton: o.ton, g: o.gratuite, e: o.essai }));
        else {
          dit(o && o.pfs === 4 && !o.coche && o.gratuite, '  sans abonnement : la ligne du Gratuit ; Une plateforme propose les quatre plateformes, rien coché', JSON.stringify(o && { pfs: o.pfs, coche: o.coche, g: o.gratuite }));
          // Abonnement pas encore exigé (« sans ») : « VRM est gratuit pour l'instant », aucun mot ni bouton d'essai ; exigé
          // (Gratuit) : l'essai, sa durée du SERVEUR sur le bouton, « sans carte ».
          if (etat === 'sans') dit(o && !o.essai && /gratuit pour l’instant/i.test(o.libre) && !/essai|jours gratuits/i.test(o.libre) && o.places === '37', '  pas encore exigé : « VRM est gratuit pour l’instant », aucun essai proposé ; « plus que 37 places »', JSON.stringify(o && { e: o.essai, libre: o.libre, places: o.places }));
          else dit(o && o.essai && /sans carte/i.test(o.essaiPhrase) && /3 jours/.test(o.boutonEssai) && !o.libre && o.places === '37', '  l’essai de 3 jours sans carte (la durée du serveur sur le bouton), et « plus que 37 places »', JSON.stringify(o && { e: o.essai, b: o.boutonEssai, ph: o.essaiPhrase.slice(0, 120), places: o.places }));
          dit(o && o.heros && o.atouts === 3 && o.reco === 'solo', '  la valeur d’abord (une phrase, trois atouts) ; « Le plus choisi » sur Une plateforme', JSON.stringify(o && { h: o.heros, a: o.atouts, r: o.reco }));
        }
        if (etat === 'gratuit') {
          const q = Object.fromEntries((o ? o.q : []).map((l) => [l.a, l]));
          dit(q.republication && q.republication.u === '3' && /3\s*\/\s*5/.test(q.republication.t) && !q.republication.plein && q.offre && q.offre.plein && /2\s*\/\s*2/.test(q.offre.t) && q.favori && q.favori.u === 'pas-su' && /—/.test(q.favori.t),
            '  quotas du Gratuit : « 3/5 ce mois-ci », « 2/2 aujourd’hui » plein marqué, « — » quand le serveur n’a pas compté', JSON.stringify(o && o.q));
        } else dit(o && o.q.length === 0, '  aucune ligne de quota hors Gratuit', JSON.stringify(o && o.q));
        // Les quatre offres tiennent sur un écran avec « Pourquoi ? » REPLIÉ (le détail du Gratuit est un dépli voulu).
        if (etat === 'gratuit' && o) {
          await pg.locator('[data-gratuit-pourquoi]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(300);
          const h = await pg.evaluate(() => { const l = document.querySelector('[data-offres]'); return document.querySelector('[data-gratuit-detail]') ? -1 : (l ? Math.round(l.getBoundingClientRect().height) : -1); });
          o.hListe = h;
        }
        dit(o && o.range && o.deborde <= 0, `  ${largeur} : les offres entières, sans chevauchement, rien ne déborde`, String(o && o.deborde));
        dit(o && o.hRangees.length >= 3 && o.hRangees.every((h) => h >= 56 && h <= 84) && o.taillePrix <= 22 && o.largeurListe <= 562 && (largeur > 600 || (o.hListe > 0 && o.hListe <= 420)),
          `  ${largeur} : liste compacte (rangées 56–84 px, prix ≤ 22 px, ≤ 560 px de large, les offres tiennent sur un écran)`, JSON.stringify(o && { h: o.hRangees, p: o.taillePrix, l: o.largeurListe, hl: o.hListe }));
        if (etat === 'sans' || etat === 'gratuit') dit(o && o.pleins === 1, '  un seul bouton plein', String(o && o.pleins));
        // La vitrine depuis son haut (la phrase et les atouts), sinon la liste.
        await pg.evaluate(() => { const h = document.querySelector('[data-vitrine-heros]') || document.querySelector('[data-offres]'); if (!h) return; h.scrollIntoView({ block: 'start' });
          // la barre du haut est collante : le héros se montre ENTIER dessous (pas coupé par le titre).
          let p = h.parentElement; while (p && !(p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
          (p || document.scrollingElement).scrollTop -= 150; });
        await pg.waitForTimeout(300);
        await capture(pg, `offres-${etat}-${largeur}${sombre ? '-sombre' : '-clair'}`);
        if (etat === 'gratuit') { await pg.locator('[data-quotas-gratuit]').scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await capture(pg, `quotas-gratuit-${largeur}${sombre ? '-sombre' : '-clair'}`); }
        await ctx.close();
      });
    }

    console.log('\n── L’aperçu : Gratuit, Extension, ancien abonné');
    const apercu = (pg) => pg.evaluate(() => {
      const carte = document.querySelector('[data-carte-apercu]');
      // Les lignes MONTRÉES seulement (l'ancien design gardé caché, `hidden`, ne compte pas : personne ne le voit).
      const lignes = [...document.querySelectorAll('[data-vrm-ts]')].filter((e) => !e.closest('[hidden]') && e.getClientRects().length > 0).map((e) => { const l = e.closest('[data-apercu-floute]') || (e.hasAttribute('data-apercu-floute') ? e : null); return { ts: Number(e.getAttribute('data-vrm-ts')), floute: !!l }; });
      return { carte: !!carte, raison: carte && carte.getAttribute('data-apercu-raison'), floutees: document.querySelectorAll('[data-apercu-floute]').length, lignes,
        pourquoi: !!document.querySelector('[data-apercu-pourquoi]'), deborde: document.documentElement.scrollWidth - window.innerWidth };
    });
    for (const [largeur, sombre] of [[1512, false], [390, true]]) {
      const suf = `${largeur}${sombre ? '-sombre' : ''}`;
      await essaie(`gratuit journee ${suf}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.gratuit, tab: 'journee', largeur, sombre });
        await pg.waitForSelector('[data-carte-apercu]', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(1200);
        const a = await apercu(pg);
        dit(a.carte && a.raison !== 'extension' && a.floutees > 0 && erreurs.length === 0, `Gratuit ${suf} : Aujourd’hui en aperçu (carte, chiffres floutés)`, JSON.stringify({ c: a.carte, r: a.raison, f: a.floutees, e: erreurs.join('|') }));
        await capture(pg, `gratuit-aujourdhui-${suf}`);
        await ctx.close();
      });
      await essaie(`gratuit ventes ${suf}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS.gratuit, tab: 'ventes', largeur, sombre });
        await pg.waitForSelector('[data-carte-apercu]', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(800);
        const a = await apercu(pg);
        dit(a.carte && a.raison !== 'extension' && a.floutees > 0 && a.deborde <= 0, `Gratuit ${suf} : Ventes en aperçu (extrait net, suite floutée)`, JSON.stringify({ c: a.carte, r: a.raison, f: a.floutees }));
        await capture(pg, `gratuit-ventes-${suf}`);
        await ctx.close();
      });
      await essaie(`extension ${suf}`, async () => {
        // (22 déc., Julien : « tu vois tes ventes mais t'as pas la somme, tu vois tes annonces, t'as l'impression des bordereaux »)
        // L'offre Extension garde NETS Ventes, Annonces, Bordereaux et Étiquetage ; Aujourd'hui reste en aperçu avec SA carte.
        for (const tab of ['ventes', 'annonces', 'cat_bord', 'etiquetage']) {
          const v = await ouvrir(nav, { abo: ETATS.extension, tab, largeur, sombre });
          // « cat_bord » (les bordereaux) s’ouvre DANS l’écran Ventes : la racine est celle de l’écran monté, quel que soit son nom.
          await v.pg.waitForSelector('[data-attente-ecran]', { timeout: 20000 }).catch(() => {}); await v.pg.waitForTimeout(2500);
          const a = await apercu(v.pg);
          const racine = await v.pg.evaluate((t) => { const e = document.querySelector(`[data-attente-ecran="${t}"]`) || document.querySelector('[data-attente-ecran]'); return e ? (e.hasAttribute('data-apercu') ? 'apercu' : 'net') : 'absent'; }, tab);
          dit(!a.carte && a.floutees === 0 && racine === 'net' && a.deborde <= 0, `Extension ${suf} : ${tab} NET (aucune carte, rien de flouté)`, JSON.stringify({ c: a.carte, f: a.floutees, racine }));
          await capture(v.pg, `extension-${tab}-${suf}`);
          await v.ctx.close();
        }
        {
          const n = await ouvrir(nav, { abo: ETATS.extension, tab: 'journee', largeur, sombre });
          await n.pg.waitForSelector('[data-carte-apercu]', { timeout: 10000 }).catch(() => {}); await n.pg.waitForTimeout(1200);
          const b = await apercu(n.pg);
          dit(b.carte && b.raison === 'extension' && b.floutees > 0, `Extension ${suf} : Aujourd’hui en aperçu, SA carte`, JSON.stringify({ c: b.carte, r: b.raison, f: b.floutees }));
          await capture(n.pg, `extension-journee-${suf}`);
          await n.ctx.close();
        }
        const r = await ouvrir(nav, { abo: ETATS.extension, tab: 'settings', largeur, sombre });
        await r.pg.waitForTimeout(1500);
        const c = await apercu(r.pg);
        dit(!c.carte && c.floutees === 0, `Extension ${suf} : Paramètres net (on y change d’offre)`, JSON.stringify({ c: c.carte, f: c.floutees }));
        await r.ctx.close();
        // (21 déc.) L'écran Automatismes reste NET et modifiable au Gratuit et à l'Extension (réglages par le serveur).
        for (const etat of ['extension', 'gratuit']) {
          const au = await ouvrir(nav, { abo: ETATS[etat], tab: 'automatisations', largeur, sombre });
          await au.pg.waitForTimeout(1800);
          const d = await apercu(au.pg);
          dit(!d.carte && d.floutees === 0, `${etat} ${suf} : Automatismes net (modifiable)`, JSON.stringify({ c: d.carte, f: d.floutees }));
          await capture(au.pg, `${etat}-automatismes-${suf}`);
          await au.ctx.close();
        }
      });
      await essaie(`ancien ${suf}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS.ancien, tab: 'ventes', largeur, sombre });
        // L'onglet « Toutes » MONTRÉ (au téléphone il est sous les cases ; l'ancien design caché en porte un aussi).
        await pg.locator('[data-colis-onglet-choix="toutes"]').filter({ visible: true }).first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForSelector('[data-carte-apercu]', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(1200);
        const a = await apercu(pg);
        const fin = Date.parse(FIN_ANCIEN);
        const avant = a.lignes.filter((l) => l.ts <= fin), apres = a.lignes.filter((l) => l.ts > fin);
        dit(a.carte && a.pourquoi && a.lignes.length >= 4, `ancien ${suf} : la carte et son « Pourquoi ? », « Toutes » s’ouvre (onglet touchable) et montre ses ventes datées`, JSON.stringify({ c: a.carte, p: a.pourquoi, n: a.lignes.length }));
        dit(avant.length > 0 && avant.every((l) => !l.floute), `ancien ${suf} : chaque vente d’AVANT la fin reste nette (${avant.length})`, JSON.stringify(avant));
        dit(apres.length === 0 || apres.slice(3).every((l) => l.floute), `ancien ${suf} : les ventes d’APRÈS, au-delà de l’extrait, sont floutées (${apres.length})`, JSON.stringify(apres));
        await capture(pg, `ancien-ventes-${suf}`);
        // Relire n'est pas agir : toucher une vente (même nette) ne fait que montrer la carte.
        const signeAvant = await pg.evaluate(() => Number((document.querySelector('[data-carte-apercu]') || {}).getAttribute?.('data-signe') || 0));
        await pg.locator('[data-vrm-ts]').filter({ visible: true }).first().click({ timeout: 4000, force: true }).catch(() => {});
        await pg.waitForTimeout(500);
        const g = await pg.evaluate(() => ({ signe: Number((document.querySelector('[data-carte-apercu]') || {}).getAttribute?.('data-signe') || 0), feuille: !!document.querySelector('[role="dialog"]:not([data-carte-apercu])') }));
        dit(g.signe > signeAvant && !g.feuille, `ancien ${suf} : toucher une vente ne fait que montrer la carte (aucune feuille)`, JSON.stringify({ avant: signeAvant, ...g }));
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log(`\n  captures : ${CAPTURES}`);
    console.log(ko ? `\n❌ plans-solo-pro (rendu) : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ plans-solo-pro (rendu) : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
