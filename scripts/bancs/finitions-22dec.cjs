require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FINITIONS DU 22 DÉC. » (lot finitions-22dec) — RENDU, faux serveur (tout inventé ici) :
//    Q1 Aujourd'hui, le serveur dit « demander » : la question à une semaine, deux champs facultatifs, « Envoyer » éteint
//       tant que les deux sont vides, cibles ≥ 44 px ; « Envoyer » poste { action: 'repondre', aide, gene } puis « Merci » ;
//    Q2 « × » (plus tard) poste « plus-tard » et la carte part ; « Non merci » poste « non-merci » ;
//    Q3 le serveur ne dit pas « demander » (ou ne répond pas) : aucune carte ;
//    Q4 Administration (propriétaire) : le compteur et la liste des réponses, aucun identifiant ;
//  (Le glisser se juge par les bancs des rangées, `_gestes-rangee.cjs` et `annonces-gestes-ligne.cjs`, et la règle par
//   scripts/audit-balayage-ios.cjs.)
//  390 px tactile et 1512 px, clair ET sombre ; rien ne déborde ; aucune erreur de page ; captures à regarder.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const H = require('./_ux-harnais.cjs');
let DEJA_IDS = [];
try { DEJA_IDS = JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href]).toString()); } catch (_) {}
const dejaVus = () => ({ vrm_aides_accueil: { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} }, vrm_nouveau_feuille: { ids: DEJA_IDS, at: new Date(Date.now() - 864e5).toISOString() }, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA_IDS.map((id) => [id, new Date(Date.now() - 864e5).toISOString()])) } });
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (26200 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-finitions-22dec');
fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, ok = 0; const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }).catch(() => {}); captures.push(f); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const DEMANDER = { ok: true, demander: true, plusTardPossible: true };
const REPONSES = { ok: true, compteur: { reponses: 2, aide: 2, gene: 1, refus: 1, plusTard: 1 }, reponses: [
  { aide: 'Les codes de retrait au même endroit.', gene: 'Le chargement le matin est un peu long.', at: '2026-12-21T09:00:00Z' },
  { aide: 'Les bordereaux en un PDF.', gene: '', at: '2026-12-19T18:30:00Z' } ] };
const jour = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const courbe = (n0) => Array.from({ length: 90 }, (_, k) => ({ jour: jour(89 - k), n: n0 + Math.floor(k / 9) }));
const PILOTAGE = () => ({ ok: true, at: H.iso(0), inscrits: { total: 42, aujourdhui: 2, j7: 4, nouveaux30: 7, courbe: courbe(32) }, actifs: { j7: 18, j30: 29 }, essais: { enCours: 3, finis: 11, convertis: 6, taux: 54.5 },
  abonnes: { total: 9, impayes: 1, resiliationsProgrammees: 2, parPlan: null }, revenus: { etat: 'base', pourquoi: 'stripe-absent', mensuelCentimes: 13592, devise: 'eur', abonnements: 8, sansPlan: 1, modeTest: 0, parPlan: { solo: 8, pro: 0 }, auMoins: true },
  mouvements: null, desabonnements: { n: 1, source: 'base' }, incidents: { ouverts: [], fermes30: 0, dernier: null, sondesA: H.iso(0), sondesArretees: false }, plantages: { types: 0, n: 0, tombes: 0 },
  satisfaction: { n: 0, moyenne: null, repartition: [0, 0, 0, 0, 0], commentaires: [] }, historique: { depuis: jour(0), actifs7: [], abonnes: [], mensuelCentimes: [] }, raisons: { mouvements: 'stripe-absent' } });

async function ouvrir(nav, { W = 390, sombre = false, question = DEMANDER, tab = 'journee', proprio = false, lignes = [] }) {
  const posts = [], lus = [];
  const o = await H.ouvrir(nav, { PORT, W, sombre, tab, base: { lignes: [H.MAIN({ ...dejaVus(), vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: H.iso(1), at: H.iso(1) }, vrm_je_vends: { choix: 'sneakers', at: H.iso(1) }, vrm_configuration: { etat: 'fait', at: H.iso(1), statut: null, version: 1 } }), { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } }, ...lignes], comptes: H.COMPTE, panne: null },
    api: (u) => (/mode=question/.test(u) && lus.push(u) ? (/vue=tous/.test(u) ? (proprio ? { body: REPONSES } : { status: 403, body: { ok: false } }) : question === null ? { status: 503, body: { ok: false } } : { body: question })
      : /mode=avis/.test(u) ? { body: { ok: true, demander: false, plusTardPossible: false, mien: null } }
      : /mode=pilotage/.test(u) && !/quoi=/.test(u) ? (proprio ? { body: PILOTAGE() } : { status: 403, body: { ok: false } })
      : /mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: proprio, configure: true, actif: true, acces: true, statut: 'active' } } : null) });
  o.pg.on('request', (q) => { if (/mode=question/.test(q.url()) && q.method() === 'POST') { try { posts.push(JSON.parse(q.postData() || '{}')); } catch (_) {} } });
  return { ...o, posts, lus };
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── Q1 la question à une semaine');
    for (const [W, sombre] of [[390, false], [390, true], [1512, false], [1512, true]]) {
      await essaie(`question ${W}${sombre ? ' sombre' : ''}`, async () => {
        const o = await ouvrir(nav, { W, sombre });
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-qs="question"]')), 40000);
        if (!vu) console.log('    (diagnostic) lu=' + o.lus.length + ' bas=' + (await o.pg.$$('[data-tb="bas"]')).length + ' qa=' + (await o.pg.$$('[data-qa]')).length);
        await o.pg.locator('[data-qs="question"]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-qs="question"]'); if (!c) return null; const env = c.querySelector('[data-qs-envoyer]'); const f = c.querySelector('[data-qs-fermer]'); const h = (x) => x ? Math.round(x.getBoundingClientRect().height) : 0; const w = (x) => x ? Math.round(x.getBoundingClientRect().width) : 0;
          return { texte: c.innerText.replace(/\s+/g, ' '), champs: c.querySelectorAll('textarea').length, envOff: !!env && (env.disabled || env.getAttribute('aria-disabled') === 'true'), hEnv: h(env), hF: h(f), wF: w(f), hT: Math.min(...[...c.querySelectorAll('textarea')].map(h)) }; });
        dit(vu && r && r.champs === 2 && /aide/i.test(r.texte) && /gêne/i.test(r.texte), `${W} px : la question, deux champs`, r && r.texte);
        dit(r && r.envOff, '  « Envoyer » éteint tant que les deux champs sont vides');
        dit(r && r.hEnv >= 44 && r.hF >= 44 && r.wF >= 44 && r.hT >= 44, `  cibles ≥ 44 px (envoyer ${r && r.hEnv}, croix ${r && r.hF}×${r && r.wF}, champs ${r && r.hT})`);
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        await capture(o.pg, `qs-${W}-${sombre ? 'sombre' : 'clair'}`);
        if (W === 390 && !sombre) {
          await o.pg.fill('[data-qs-aide]', 'Les codes de retrait.'); await o.pg.waitForTimeout(150);
          await capture(o.pg, 'qs-rempli-390-clair');
          await o.pg.click('[data-qs-envoyer]'); await o.pg.waitForTimeout(700);
          const p = o.posts.find((x) => x.action === 'repondre');
          dit(p && /codes/.test(p.aide) && !p.gene, '  « Envoyer » : la réponse (un seul champ rempli suffit)', JSON.stringify(o.posts));
          dit(!!(await o.pg.$('[data-qs="merci"]')), '  « Merci »');
          await capture(o.pg, 'qs-merci-390-clair');
        }
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    console.log('\n── Q2 plus tard, non merci');
    await essaie('plus tard', async () => {
      const o = await ouvrir(nav, { W: 1512 });
      await H.attendre(o.pg, async () => !!(await o.pg.$('[data-qs-fermer]')), 20000);
      await o.pg.locator('[data-qs-fermer]').scrollIntoViewIfNeeded().catch(() => {});
      await o.pg.click('[data-qs-fermer]'); await o.pg.waitForTimeout(700);
      dit(o.posts.some((x) => x.action === 'plus-tard') && !(await o.pg.$('[data-qs="question"]')), '« × » : « plus tard » posté, la carte part', JSON.stringify(o.posts));
      await o.ctx.close();
    });
    await essaie('non merci', async () => {
      const o = await ouvrir(nav, {});
      await H.attendre(o.pg, async () => !!(await o.pg.$('[data-qs-non-merci]')), 20000);
      await o.pg.locator('[data-qs-non-merci]').scrollIntoViewIfNeeded().catch(() => {});
      await o.pg.click('[data-qs-non-merci]'); await o.pg.waitForTimeout(700);
      dit(o.posts.some((x) => x.action === 'non-merci') && !(await o.pg.$('[data-qs="question"]')), '« Non merci » : posté, la carte part', JSON.stringify(o.posts));
      await o.ctx.close();
    });
    console.log('\n── Q3 pas demandé');
    for (const [nom, question] of [['pas demandé', { ok: true, demander: false, plusTardPossible: false }], ['serveur muet', null]]) {
      await essaie(nom, async () => {
        const o = await ouvrir(nav, { question });
        await o.pg.waitForTimeout(8000);
        dit(!(await o.pg.$('[data-qs="question"]')), `${nom} : aucune carte`);
        await o.ctx.close();
      });
    }
    console.log('\n── Q4 Administration');
    for (const [W, sombre] of [[390, false], [1512, true]]) {
      await essaie('admin ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre, tab: 'settings', proprio: true, question: { ok: true, demander: false } });
        await H.attendre(o.pg, async () => !!(await o.pg.$('[data-categorie-contient*=" pilotage "], [data-reglage-pilotage]')), 20000);
        if (!(await o.pg.locator('[data-reglage-pilotage]:visible').count())) await o.pg.locator('[data-categorie-contient*=" pilotage "]:visible').first().click().catch(() => {});
        await o.pg.waitForTimeout(500);
        await o.pg.locator('[data-reglage-pilotage]:visible').first().scrollIntoViewIfNeeded().catch(() => {});
        await o.pg.locator('[data-reglage-pilotage]:visible').first().click().catch(() => {});
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-qs-proprio="2"]')), 15000);
        await o.pg.locator('[data-qs-admin]').first().scrollIntoViewIfNeeded().catch(() => {});
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-qs-proprio]'); if (!c) return null; const v = (k) => (c.querySelector(`[data-qs-n="${k}"]`) || {}).innerText || ''; return { lignes: c.querySelectorAll('[data-qs-ligne]').length, rep: v('reponses'), texte: c.innerText.replace(/\s+/g, ' ') }; });
        dit(vu && r && r.lignes === 2 && /2/.test(r.rep) && /codes de retrait/.test(r.texte), `${W} px : compteur et 2 réponses`, r && JSON.stringify(r));
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        await capture(o.pg, `qs-admin-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc finitions-22dec : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
