require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SOLO ET PRO » — ⚠️ 19 déc. 2026 (Julien : « on peut faire 20, et 25 ») :
//  Solo 20,00 € = UNE plateforme choisie par lui, tous ses comptes ; Pro 25,00 € =
//  toutes les plateformes. Rendu réel (dist/), données du mode exemple (comptes
//  Vinted 111 et 222, inventés) + quatre ventes inventées sur 222 ; faux serveur :
//    · Pro et Solo Vinted : toutes les ventes Vinted dans la liste, aucun aperçu ;
//    · Solo Leboncoin : AUCUNE vente Vinted dans la liste ; ses ventes Vinted en
//      aperçu — 3 nettes par compte, la suite floutée, `inert`, « Passer à Pro » ;
//    · Solo sans plateforme : rien bridé, la coque demande ; la feuille « Quelle
//      plateforme ? » (rien coché ni envoyé avant SON clic), puis la liste suit ;
//    · Paramètres → Abonnement : deux cartes, 20,00 € et 25,00 €, une ligne, un
//      bouton ; sans abonnement, Solo demande la plateforme en un toucher ;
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
const PRIX = { montant: 20, devise: 'eur', intervalle: 'month' };
const ABO = { montant: 20, devise: 'eur', intervalle: 'month', texte: '20,00 € / mois' };
const OFFRES = { solo: { texte: '20,00 € / mois', ouvert: true }, pro: { ouvert: true, texte: '25,00 € / mois' } };
const base = { ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: false, prix: PRIX, prixConforme: true, prixStripe: null, statut: 'active', finPeriode: new Date(Date.now() + 20 * J).toISOString(), annuleFinPeriode: false, prixAbonnement: ABO, offres: OFFRES };
const PF = (id, le = null) => ({ id, le, prochainChangement: le ? new Date(Date.parse(le) + 30 * J).toISOString() : null });
const ETATS = {
  pro: { ...base, plan: 'pro', plateformeSolo: null },
  soloVinted: { ...base, plan: 'solo', plateformeSolo: PF('vinted') },
  soloLbc: { ...base, plan: 'solo', plateformeSolo: PF('leboncoin', new Date(Date.now() - 2 * J).toISOString()) },
  soloSansChoix: { ...base, plan: 'solo', plateformeSolo: null },
  sans: { ...base, statut: null, plan: null, plateformeSolo: null, finPeriode: null, prixAbonnement: null, essai: null },
};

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

    console.log('\n── Paramètres → Abonnement : deux cartes, 20 € et 25 €');
    const cas = [];
    for (const etat of ['soloVinted', 'sans']) for (const largeur of [390, 1512]) for (const sombre of [false, true]) cas.push([etat, largeur, sombre]);
    for (const [etat, largeur, sombre] of cas) {
      await essaie(`offres ${etat} ${largeur}${sombre ? ' sombre' : ''}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS[etat], tab: 'settings', largeur, sombre });
        await pg.waitForSelector('[data-offres]', { timeout: 12000 }).catch(() => {});
        // (20 déc., offres-page) Sans abonnement, Pro est choisie par défaut : les quatre plateformes s'ouvrent quand on choisit Solo.
        if (etat === 'sans') { await pg.evaluate(() => { const e = document.querySelector('[data-offre="solo"]'); if (e) e.click(); }); await pg.waitForTimeout(500); }
        const o = await pg.evaluate(() => {
          const g = document.querySelector('[data-offres]'); if (!g) return null;
          const c = (k) => g.querySelector(`[data-offre="${k}"]`);
          const rs = [c('solo'), c('pro')].map((e) => e && e.getBoundingClientRect());
          return { plan: g.getAttribute('data-plan'), solo: c('solo') && c('solo').querySelector('[data-prix-centimes]').getAttribute('data-prix-centimes'), pro: c('pro') && c('pro').querySelector('[data-prix-centimes]').getAttribute('data-prix-centimes'),
            soloTxt: c('solo') && c('solo').innerText, proTxt: c('pro') && c('pro').innerText, pfs: g.querySelectorAll('[data-plateforme]').length, coche: (g.querySelector('[data-plateforme][aria-checked="true"]') || {}).dataset,
            ton: (g.querySelector('[data-offre-actuelle]') || {}).dataset, cote: rs[0] && rs[1] && Math.abs(rs[0].top - rs[1].top) < 4,
            deborde: document.documentElement.scrollWidth - window.innerWidth, achats: !!g.querySelector('[data-achats-illimites]') };
        });
        const nom = `${etat} ${largeur}${sombre ? ' sombre' : ''}`;
        dit(o && o.solo === '2000' && o.pro === '2500' && /(^|\D)20(,00)?\s?€/.test(o.soloTxt) && /(^|\D)25(,00)?\s?€/.test(o.proTxt) && erreurs.length === 0, `${nom} : Solo 20,00 € · Pro 25,00 €`, JSON.stringify(o && { s: o.solo, p: o.pro, e: erreurs.join('|') }));
        if (etat === 'soloVinted') dit(o && o.ton && o.ton.offre === 'solo' && o.coche && o.coche.plateforme === 'vinted', '  « ton offre » sur Solo, Vinted coché', JSON.stringify(o && { ton: o.ton, coche: o.coche }));
        else dit(o && o.pfs === 4 && !o.coche, '  sans abonnement : Solo propose les quatre plateformes, rien coché', JSON.stringify(o && { pfs: o.pfs, coche: o.coche }));
        dit(await pg.evaluate(() => !!document.querySelector('[data-achats-illimites]')), '  la ligne « comptes d’achat illimités »');
        if (largeur === 1512) dit(o && o.cote, '  1512 : côte à côte'); else dit(o && o.deborde <= 0, '  390 : rien ne déborde', String(o && o.deborde));
        await pg.locator('[data-offres]').scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForTimeout(300);
        await capture(pg, `offres-${etat}-${largeur}${sombre ? '-sombre' : '-clair'}`);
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
