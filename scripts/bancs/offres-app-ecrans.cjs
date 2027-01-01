// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE ÉCRAN À LA BONNE OFFRE » (1er janv. 2027) — le rendu de ce que scripts/audit-offres-app.cjs juge dans la règle.
//  390 px au doigt et 1512 px. Données INVENTÉES ; aucun hôte réel. La réponse d'abonnement est celle du serveur (`droitsDuPlan`).
//    B  une base eBay (ventes, annonces, argent) : Starter eBay ne lit aucune somme, ouvre ses ventes et ses messages sans qu'on lui
//       propose Pro, et « Clients » montre l'offre ; Pro eBay lit tout (rien de retiré à qui paie) ;
//    V  une base Vinted : Gratuit et Pro Vinted — la valeur des annonces, les cartes, « Relier eBay » hors offre, les retours par modèle.
//    M  le serveur ne répond pas, et le propriétaire : jamais « fermé » à qui paie.
//  BANC_DIST=<build> (le build d'avant ⇒ rouge) · TAILLES=390,1512 · PARTIES=B,V · SHOTS=<dossier>
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '5437';
const path = require('path'), fs = require('fs'), os = require('os');
const E = require('./_ebay-telephone-base.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-offres-app'); fs.mkdirSync(SHOTS, { recursive: true });
const PARTIES = (process.env.PARTIES || 'B,V,M').split(','), TAILLES = (process.env.TAILLES || '390,1512').split(',').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${c ? '' : ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500)}`); };
const json = (r, o, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(o) });

(async () => {
  const R = await import('file://' + path.join(__dirname, '../../api/_lib/plan-regle.js'));
  const EXD = await import('file://' + path.join(__dirname, '../../src/exempleDonnees.js')), EXB = await import('file://' + path.join(__dirname, '../../src/exempleBase.js'));
  const abo = (plan, site) => ({ ok: true, proprietaire: false, configure: true, obligatoire: true, acces: true, lecture: true, lectureSeule: false, actif: plan !== 'gratuit', statut: plan === 'gratuit' ? null : 'active', plan,
    droits: R.droitsDuPlan(plan, site), plateformeSolo: site ? { id: site } : null, ouvertes: ['vinted', 'ebay'], limites: R.LIMITES_OFFRES, quotas: null, comptesVinted: null, essaiDispo: false, finAncien: null,
    offres: { extension: { ouvert: true }, pro: { ouvert: true }, illimite: { ouvert: true } } });
  await new Promise((r) => E.srv.listen(E.PORT, r));
  const nav = await E.naviguer();
  const U = `http://localhost:${E.PORT}/`;
  const attendre = async (pg, f, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(f, a).catch(() => false)) return true; await pg.waitForTimeout(250); } return false; };
  const aller = async (pg, q, ms = 3500) => { await pg.goto(U + q, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(ms); };
  const photo = (pg, n) => pg.screenshot({ path: path.join(SHOTS, n + '.png') }).catch(() => {});
  const ile = (pg) => pg.evaluate(() => !!document.querySelector('[data-ile-offre-app]'));
  const SEL = { recu: '[data-ebay-argent-recu]', pays: '[data-ebay-pays]', verse: '[data-ebt-chiffre="verse"]', mois: '[data-ebt-chiffre="mois"]', total: '[data-ebe-recu-total]', resume: '[data-plat-resume]', kpi: '[data-kpi="ca"]' };
  const lireSommes = (pg) => pg.evaluate((SEL) => Object.fromEntries(Object.entries(SEL).map(([k, s]) => { const e = document.querySelector(s); return [k, e ? { t: e.innerText.replace(/\s+/g, ' ').slice(0, 80), a: e.getAttribute(s.slice(1, -1).split('=')[0]) || '', n: e.getAttribute('data-n') || e.getAttribute('data-kpi-valeur') || '' } : null]; })), SEL);
  const chiffre = (x) => !!x && (/\d[\d\s\u202f\u00a0]*([.,]\d+)?\s*€/.test(x.t) || /^\d+(\.\d+)?$/.test(x.a) || /^\d+(\.\d+)?$/.test(x.n));
  const mois = new Date(Date.now() - 36e5).toISOString();   // un versement de ce mois
  const ARGENT = { ok: true, solde: { dispo: { v: 85.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 0, c: 'EUR' } }, versements: [{ id: 'P1', statut: 'SUCCEEDED', date: mois, montant: { v: 321.45, c: 'EUR' }, n: 3 }], commandes: {}, horsVente: {}, complet: true };
  try {
    for (const W of TAILLES) {
      if (PARTIES.includes('B')) for (const plan of ['extension', 'pro']) {
        const T = `${plan === 'pro' ? 'Pro' : 'Starter'} eBay ${W}`, paie = plan === 'pro';
        const o = await E.ouvrir(nav, { W, H: W < 600 ? 844 : 950, section: 'ventes' });
        const erreurs = o.erreurs, pg = o.pg;
        await pg.route(/mode=abonnement/, (r) => json(r, abo(plan, 'ebay')));
        await pg.route('**/api/ebay**', async (r) => { let c = {}; try { c = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
          if (c.action === 'argent') return json(r, paie ? ARGENT : { ...ARGENT, sommesFermees: true });
          if (c.action === 'tableau') return json(r, { ok: true, capturedAt: Date.now(), argent: ARGENT, trafic: { annonces: [], invisibles: { invisibles: [], sansChiffres: [] } }, sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 2 }, messages: { n: 3 } });
          if (c.action === 'balance' || c.action === 'solde') return json(r, { ok: true, dispo: 85.4, devise: 'EUR' });
          if (/^crm/.test(c.action || '') && !paie) return json(r, { ok: false, reason: 'offre-crm', error: 'Le CRM est dans l’offre Pro.' }, 403);
          return r.fallback(); });
        const vus = {};
        for (const [nom, q] of [['commandes', '?tab=plat_ebay&section=ventes'], ['tableau', '?tab=plat_ebay&section=tableau'], ['argent', '?tab=plat_ebay&section=argent'], ['annonces', '?tab=plat_ebay&section=annonces'], ['accueil', '?tab=ebay'], ['reglages', '?tab=settings&reglage=ebay']]) {
          await aller(pg, q, 4500); vus[nom] = await lireSommes(pg); await photo(pg, `${plan}-ebay-${W}-${nom}`);
          if (process.env.VOIR) console.log('   ', nom, JSON.stringify(vus[nom]));
          if (!paie) { const f = Object.entries(vus[nom]).filter(([, x]) => chiffre(x)); dit(f.length === 0, `${T} · ${nom} : aucune somme, ni au texte ni aux attributs`, f); }
        }
        if (paie) { const lus = new Set(Object.values(vus).flatMap((v) => Object.entries(v).filter(([, x]) => chiffre(x)).map(([k]) => k))); dit(['recu', 'verse'].every((k) => lus.has(k)), `${T} : ses sommes se lisent (rien n'est retiré à qui paie)`, [...lus]); }
        for (const id of ['ebay_ventes', 'ebay_messages']) {
          await aller(pg, '?tab=plat_ebay&section=annonces', 2500);
          await pg.evaluate((id) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + id })), id); await pg.waitForTimeout(1800);
          dit(!(await ile(pg)), `${T} · toucher « ${id} » ouvre l'écran, sans proposer une autre offre`);
        }
        await aller(pg, '?tab=plat_ebay&section=clients', 3500); await photo(pg, `${plan}-ebay-${W}-clients`);
        const cl = await pg.evaluate(() => { const e = document.querySelector('[data-crm-ferme]'); return { carte: !!e, cible: e && e.getAttribute('data-proposer-cible'), crm: !!document.querySelector('[data-crm-ebay]') }; });
        dit(paie ? cl.crm && !cl.carte : cl.carte && cl.cible === 'pro' && !cl.crm, `${T} · Clients : ${paie ? 'les fiches des acheteurs' : 'la carte de Pro, pas un écran vide'}`, cl);
        dit(erreurs.length === 0, `${T} : aucune erreur de page`, erreurs);
        await o.ctx.close();
      }
      if (PARTIES.includes('V')) for (const [cle, x] of [['gratuit', abo('gratuit')], ['pro', abo('pro', 'vinted')], ['starter', abo('extension', 'vinted')]].filter(([k]) => !process.env.OFFRES || process.env.OFFRES.split(',').includes(k))) {
        const T = `${{ pro: 'Pro Vinted', starter: 'Starter Vinted', gratuit: 'Gratuit' }[cle]} ${W}`, paie = cle === 'pro', mobile = W < 600;
        const jeu = EXD.jeuExemple(Date.now());
        const ctx = await nav.newContext({ viewport: { width: W, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
        const pg = await ctx.newPage(), erreurs = [], partis = []; pg.on('pageerror', (e) => erreurs.push(e.message));
        const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: EXD.UID_EXEMPLE, email: 'vendeuse@exemple.test', created_at: new Date().toISOString() } };
        await pg.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
          const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); } catch (_) {} }, SESSION);
        await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
        await pg.route('**/auth/v1/**', (r) => json(r, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }));
        await pg.route('**/rest/v1/**', (r) => { const u = new URL(r.request().url()), table = u.pathname.slice('/rest/v1/'.length).split('/')[0]; if (table === 'rpc') return json(r, []);
          const t = table === 'app_data' ? { lignes: jeu.lignes } : table === 'vinted_accounts' ? { lignes: jeu.comptes } : { lignes: [] };
          const s = EXB.servirTable(t, { methode: r.request().method(), url: u.pathname + u.search, entetes: r.request().headers(), corps: r.request().postData(), owner: EXD.UID_EXEMPLE });
          return r.fulfill({ status: s.status, headers: s.headers, body: s.status === 204 || s.body == null ? '' : (typeof s.body === 'string' ? s.body : JSON.stringify(s.body)) }); });
        await pg.route('**/api/**', (r) => { const u = r.request().url(); if (/mode=abonnement/.test(u)) return json(r, x);
          if (/\/api\/ebay/.test(u)) { const c = r.request().postData() || ''; if (/authurl/.test(c)) { partis.push(c); return json(r, { ok: false, error: 'eBay n’est pas dans ton offre.' }, 402); } return json(r, { ok: true, ready: true, canConsent: true, connected: false, comptes: [] }); } return json(r, { ok: true }); });
        if (cle !== 'gratuit') {
          // LA RECHERCHE et LE SCANNER, ouverts du Menu : aucun onglet ne les garde.
          await aller(pg, '?tab=menu', 2500); await pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir'))); await pg.waitForTimeout(600); await pg.keyboard.type('Nike'); await pg.waitForTimeout(3500); await photo(pg, `${cle}-${W}-recherche`);
          const r = await pg.evaluate(() => [...document.querySelectorAll('[data-recherche-resultat]')].map((e) => e.getAttribute('data-recherche-resultat')));
          const donnees = r.filter((t) => !['aide', 'ecran', 'reglage', 'action', 'email'].includes(t));
          dit(paie ? donnees.length > 0 : donnees.length === 0, `${T} · Recherche « Nike » : ${paie ? 'ses articles' : 'aucun article ni prix (24 déc. : ses données sont dans l’extension)'}`, r);
          await aller(pg, '?tab=menu', 2500); await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:retrouver', { detail: {} }))); await pg.waitForTimeout(1500); await photo(pg, `${cle}-${W}-scanner`);
          dit((await ile(pg)) === !paie, `${T} · Scanner : ${paie ? 's’ouvre' : 'propose l’offre'}`);
        }
        if (cle === 'starter') { dit(erreurs.length === 0, `${T} : aucune erreur de page`, erreurs); await ctx.close(); continue; }
        await aller(pg, '?tab=annonces', 2500); await attendre(pg, () => { const e = document.querySelector('[data-ens-bande]'); return !e || e.getAttribute('aria-busy') !== 'true'; }, 25000); await pg.waitForTimeout(1200); await photo(pg, `${cle}-${W}-annonces`);
        if (mobile) {
          const v = await pg.evaluate(() => { const e = document.querySelector('[data-ens="valeur"]'); return e ? { v: e.getAttribute('data-ens-v'), t: e.innerText } : null; });
          dit(v && (paie ? /€/.test(v.v) : v.v === 'ferme' && !/\d/.test(v.t)), `${T} · Annonces : la valeur en vente ${paie ? 'se lit' : 'est au cadenas'}`, v);
          await pg.evaluate(() => { const e = document.querySelector('[data-ens-detail]'); if (e) e.click(); }); await pg.waitForTimeout(900); await photo(pg, `${cle}-${W}-repartition`);
          const g = await pg.evaluate(() => [...document.querySelectorAll('.ens-barre-v')].map((e) => e.textContent).join('|'));
          dit(paie ? /€/.test(g) : !/€/.test(g), `${T} · Annonces · Détail : la valeur par marque ${paie ? 'se lit' : 'n’y est pas'}`, g);
        }
        const dorm = await pg.evaluate(() => /qui dorment[^|]{0,6}·\s*\d+ €/.test(document.body.textContent));
        if (!paie) dit(!dorm, `${T} · Annonces : rien de l'ancien écran caché ne dit l'argent qui dort`);
        // « Relier mon compte eBay » : ni Gratuit ni Pro Vinted ne l'ont.
        await aller(pg, '?tab=plat_ebay&section=annonces', 3500);
        await attendre(pg, () => /Relier mon compte eBay/.test(document.body.innerText), 15000); await pg.locator('button:has-text("Relier mon compte eBay"):visible').first().click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(1500); await photo(pg, `${cle}-${W}-relier-ebay`);
        const m = await pg.evaluate(() => { const e = document.querySelector('[data-montee-site="ebay"]'), c = e && e.querySelector('[data-proposer-cible]'); return { feuille: !!e, cible: c && c.getAttribute('data-proposer-cible') }; });
        dit(m.feuille && m.cible === 'illimite' && !partis.length, `${T} · « Relier mon compte eBay » ouvre l'offre qui a eBay ; rien ne part au serveur`, { ...m, partis: partis.length });
        await aller(pg, '?tab=litiges', 4500); await photo(pg, `${cle}-${W}-litiges`);
        const l = await pg.evaluate(() => { const e = document.querySelector('[data-retours-modeles]'); return e ? { e: e.getAttribute('data-retours-modeles'), taux: e.querySelectorAll('[data-taux-retour]').length, cible: (e.querySelector('[data-proposer-cible]') || { getAttribute: () => null }).getAttribute('data-proposer-cible') } : null; });
        dit(l && (paie ? l.e !== 'ferme' : l.e === 'ferme' && l.taux === 0 && l.cible === 'pro'), `${T} · Litiges : les taux par modèle ${paie ? 'se lisent' : 'sont au cadenas (Pro)'}`, l);
        if (!paie) {
          await aller(pg, '?tab=emails', 4500); await photo(pg, `${cle}-${W}-emails`);
          const c = await pg.evaluate(() => { const e = document.querySelector('[data-carte-apercu]'); return e && e.getAttribute('data-proposer-cible'); });
          dit(c === 'extension', `${T} · E-mails : la carte propose Starter, qui l'ouvre`, c);
          await aller(pg, '?tab=premierspas', 4500); await photo(pg, `${cle}-${W}-premierspas`);
          const p = await pg.evaluate(() => [...document.querySelectorAll('[data-pe-etape]')].map((e) => e.getAttribute('data-pe-etape')));
          dit(p.length > 0 && !p.includes('benefice') && !p.includes('numeros'), `${T} · Premiers pas : aucun geste qui n'est pas dans l'offre`, p);
        } else {
          await aller(pg, '?tab=automatisations', 4500); await photo(pg, `${cle}-${W}-automatisations`);
          const f = await pg.evaluate(() => [...document.querySelectorAll('[data-auto-ferme]')].map((e) => e.getAttribute('data-auto-carte') + ':' + e.getAttribute('data-auto-ferme')));
          dit(f.every((t) => !/:pro$/.test(t)), `${T} · Automatisations : aucun cadenas ne lui vend SON offre`, f);
        }
        dit(erreurs.length === 0, `${T} : aucune erreur de page`, erreurs);
        await ctx.close();
      }
    }
    // M : LE SERVEUR MUET (l'offre ne se lit pas). Un Pro dont l'offre a été lue une fois garde ses chiffres ; sans offre gardée, « — ». Jamais un cadenas,
    //     jamais « Inclus dans Pro ». Le propriétaire LU : tout est ouvert.
    if (PARTIES.includes('M')) for (const W of TAILLES) for (const cas of ['proprietaire', 'muet', 'muet-apres-pro']) {
      const o = await E.ouvrir(nav, { W, H: W < 600 ? 844 : 950, section: 'ventes' }), pg = o.pg; let muet = cas === 'muet';
      await pg.addInitScript(([u]) => { try { localStorage.removeItem('vrm_acces_direct'); localStorage.setItem('vrm_session', JSON.stringify({ access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: u, email: 'v@exemple.test' } })); localStorage.setItem('vrm_mfa_plus_tard_' + u, String(Date.now())); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); } catch (_) {} }, [EXD.UID_EXEMPLE]);
      await pg.route('**/auth/v1/**', (r) => json(r, { access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: EXD.UID_EXEMPLE, email: 'v@exemple.test' } }));
      await pg.route(/mode=abonnement/, (r) => (muet ? json(r, { erreur: 'base-injoignable' }, 503) : json(r, cas === 'proprietaire' ? { ...abo('illimite'), proprietaire: true } : abo('pro', 'ebay'))));
      if (cas === 'muet-apres-pro') { await aller(pg, '?tab=journee', 5000); muet = true; }
      const faux = [];
      for (const q of ['?tab=journee', '?tab=ventes', '?tab=annonces', '?tab=plat_ebay&section=ventes', '?tab=plat_ebay&section=argent']) {
        await aller(pg, q, cas === 'muet' ? 13500 : 4500); await photo(pg, `M-${cas}-${W}-${q.replace(/\W+/g, '_')}`);
        const f = await pg.evaluate(() => [...document.querySelectorAll('[data-calcul-ferme],[data-calcul-offre],[data-calculs-ferme],[data-ebg-sommes-fermees],[data-n="ferme"],[data-eif-total="ferme"],[data-rangee-verrou="calculs"],[data-retours-modeles="ferme"],[data-ens-v="ferme"]')].map((e) => e.outerHTML.slice(0, 90)));
        if (f.length) faux.push(q + ' ⇒ ' + f[0]);
      }
      dit(faux.length === 0, `${{ proprietaire: 'Propriétaire', muet: 'Serveur muet, aucune offre gardée', 'muet-apres-pro': 'Serveur muet, Pro déjà lu' }[cas]} ${W} : aucun cadenas de somme nulle part`, faux);
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’est arrêté', String(e && e.stack || e)); }
  await nav.close().catch(() => {}); E.srv.close();
  console.log(`\n  captures : ${SHOTS}\n${ko ? '❌' : '✅'} offres-app-ecrans : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
