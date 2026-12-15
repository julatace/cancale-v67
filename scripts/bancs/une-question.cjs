require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « UNE QUESTION ? » (1er déc. 2026, lot aide-question) — RENDU, faux serveur (tout inventé ici) :
//    U1 l'entrée « Une question ? » (Menu au téléphone, barre latérale à l'ordinateur) ouvre la feuille : les plus posées ;
//    U2 « imprimer un bordereau » : LA réponse en tête (gestes, « M'y emmener ») ; un mot absurde : « Rien trouvé » ;
//    U3 « Écrire à VRM » : la demande d'aide ; relais posé ⇒ la case Discord, DÉCOCHÉE ; cochée ⇒ `discord: true` ;
//       relais absent ⇒ pas de case ; communauté posée ⇒ « Demander à la communauté » ouvre Discord.
//  390 px tactile (clair ET sombre) et 1512 px ; rien ne déborde ; aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const H = require('./_ux-harnais.cjs');

// Les nouveautés déjà vues et les aides d'accueil coupées (comme ux-reglages.cjs) : rien ne se pose par-dessus l'écran jugé.
let DEJA_IDS = [];
try { DEJA_IDS = require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'src', 'nouveautes.js')).href]).toString().trim() ? JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', "import(process.argv[1]).then((N)=>console.log(JSON.stringify(N.NOUVEAUTES.map((n)=>n.id))))", require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'src', 'nouveautes.js')).href]).toString()) : []; } catch (_) {}
const dejaVus = () => ({ vrm_aides_accueil: { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} }, vrm_nouveau_feuille: { ids: DEJA_IDS, at: new Date(Date.now() - 864e5).toISOString() }, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA_IDS.map((id) => [id, new Date(Date.now() - 864e5).toISOString()])) } });
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (26200 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-une-question');
fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, ok = 0; const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }).catch(() => {}); captures.push(f); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function ouvrir(nav, { W = 390, sombre = false, config = { ok: true, communaute: 'https://discord.gg/vrmAide', relais: true } }) {
  const posts = [];
  const o = await H.ouvrir(nav, { PORT, W, sombre, tab: W < 600 ? 'menu' : 'journee', base: { lignes: [H.MAIN({ ...dejaVus(), vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: H.iso(1), at: H.iso(1) }, vrm_je_vends: { choix: 'sneakers', at: H.iso(1) }, vrm_configuration: { etat: 'fait', at: H.iso(1), statut: null, version: 1 } }), { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } }], comptes: H.COMPTE, panne: null },
    api: (u) => (/mode=aide&vue=config/.test(u) ? { body: config } : /mode=aide/.test(u) ? { body: { ok: true, id: 'demande_aide_2026120114_1', at: new Date().toISOString(), discord: true } } : null) });
  o.pg.on('request', (q) => { if (/mode=aide/.test(q.url()) && q.method() === 'POST') { try { posts.push(JSON.parse(q.postData() || '{}')); } catch (_) {} } });
  await o.pg.addInitScript(() => { window.__ouverts = []; window.open = (u) => { window.__ouverts.push(String(u)); return null; }; });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  return { ...o, posts };
}
const ouvrirFeuille = async (pg) => {
  // (14 déc., barre-laterale) À l'ordinateur, « Aide » est une ligne du menu de la carte du compte : l'ouvrir d'abord.
  await H.attendre(pg, async () => !!(await pg.$('[data-question-ouvrir], [data-n-laterale] [data-nav-compte]')), 20000);
  if (!(await pg.$('[data-question-ouvrir]')) && (await pg.$('[data-n-laterale] [data-nav-compte]'))) await pg.locator('[data-n-laterale] [data-nav-compte]').first().click().catch(() => {});
  await pg.locator('[data-question-ouvrir]').first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.locator('[data-question-ouvrir]').first().click();
  return H.attendre(pg, async () => !!(await pg.$('[data-une-question]')), 12000);
};

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [W, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie(`question ${W}${sombre ? ' sombre' : ''}`, async () => {
        const o = await ouvrir(nav, { W, sombre });
        const vu = await ouvrirFeuille(o.pg);
        let s = await o.pg.evaluate(() => { const f = document.querySelector('[data-une-question]'); return f ? { e: f.getAttribute('data-une-question'), n: f.querySelectorAll('[data-question-autre]').length, ecrire: !!f.querySelector('[data-question-ecrire]'), comm: !!f.querySelector('[data-question-communaute]') } : null; });
        dit(vu && s && s.e === 'vide' && s.n === 5 && s.ecrire && s.comm, `${W} px : « Une question ? » s’ouvre : les 5 plus posées, « Écrire à VRM », « Demander à la communauté »`, JSON.stringify(s));
        await capture(o.pg, `question-vide-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.fill('[data-question-champ]', 'imprimer un bordereau'); await o.pg.waitForTimeout(300);
        s = await o.pg.evaluate(() => { const r = document.querySelector('[data-question-reponse]'); return r ? { id: r.getAttribute('data-question-reponse'), t: r.innerText.replace(/\s+/g, ' '), emmener: !!r.querySelector('[data-question-emmener]'), h: Math.round((r.querySelector('[data-question-emmener]') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height) } : null; });
        dit(s && /bordereau/i.test(s.t) && s.emmener && s.h >= 44, '  « imprimer un bordereau » : LA réponse en tête, « M’y emmener » (≥ 44 px)', JSON.stringify(s));
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        await capture(o.pg, `question-reponse-${W}-${sombre ? 'sombre' : 'clair'}`);
        if (W === 390 && !sombre) {
          await o.pg.fill('[data-question-champ]', 'zzqxw vvbn'); await o.pg.waitForTimeout(250);
          dit(!!(await o.pg.$('[data-question-rien]')) && !!(await o.pg.$('[data-question-pas-trouve="fort"]')), '  un mot absurde : « Rien trouvé », « Pas trouvé ? » en avant');
          await o.pg.click('[data-question-communaute]'); await o.pg.waitForTimeout(200);
          dit((await o.pg.evaluate(() => window.__ouverts)).includes('https://discord.gg/vrmAide'), '  « Demander à la communauté » ouvre le salon Discord');
          await o.pg.click('[data-question-ecrire]');
          await H.attendre(o.pg, async () => !!(await o.pg.$('[data-feuille-support]')), 8000);
          const c = await o.pg.$eval('[data-support-discord]', (e) => e.getAttribute('data-support-discord')).catch(() => null);
          dit(c === '0', '  « Écrire à VRM » : la case Discord proposée, DÉCOCHÉE', String(c));
          await capture(o.pg, 'question-ecrire-390-clair');
          await o.pg.fill('[data-support-texte]', 'Comment relier mon deuxième compte ?');
          await o.pg.click('[data-support-discord] input'); await o.pg.click('[data-support-envoyer]'); await o.pg.waitForTimeout(700);
          const p = o.posts.pop();
          dit(p && p.discord === true && p.depuis === 'question' && /deuxième compte/.test(p.texte) && !('email' in p), '  envoyée case cochée : `discord: true`, origine « question », aucun e-mail', JSON.stringify(p));
        }
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    await essaie('sans Discord', async () => {
      const o = await ouvrir(nav, { config: { ok: true, communaute: null, relais: false } });
      await ouvrirFeuille(o.pg);
      dit(!(await o.pg.$('[data-question-communaute]')), 'communauté pas posée : pas de bouton');
      await o.pg.click('[data-question-ecrire]');
      await H.attendre(o.pg, async () => !!(await o.pg.$('[data-feuille-support]')), 8000);
      dit(!(await o.pg.$('[data-support-discord]')), 'relais pas posé : pas de case Discord');
      await o.pg.fill('[data-support-texte]', 'Une question simple'); await o.pg.click('[data-support-envoyer]'); await o.pg.waitForTimeout(600);
      const p = o.posts.pop();
      dit(p && !('discord' in p), '  rien ne demande Discord', JSON.stringify(p));
      await o.ctx.close();
    });
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc une-question : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
