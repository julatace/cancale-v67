require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « AVIS DE VRAIS CLIENTS » (1er déc. 2026, lot avis-clients) — RENDU, faux serveur (tout inventé ici) :
//    W1 Aujourd'hui, le serveur dit « demander » : « Tu recommanderais VRM ? », 0 à 10 (cibles ≥ 44 px), la note choisie
//       ouvre le champ facultatif et la case de l'accord ; « Envoyer » poste { note, texte, accordPrenom, prenom } ; « Merci » ;
//    W2 le serveur ne dit pas « demander » (ou ne répond pas) : aucune carte ;
//    W3 « × » (plus tard) : poste « plus-tard », la carte part ;
//    W4 Paramètres (propriétaire) : « Avis des clients » liste les avis, « Afficher » seulement avec l'accord.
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
const PORT = Number(process.env.BANC_PORT) || (25800 + Math.floor(Math.random() * 400));
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-avis-clients');
fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, ok = 0; const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };
const capture = async (pg, nom) => { const f = path.join(CAPTURES, nom + '.png'); await pg.screenshot({ path: f }).catch(() => {}); captures.push(f); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const DEMANDER = { ok: true, demander: true, plusTardPossible: true, mien: null };
const LISTE = { ok: true, avis: [
  { id: 'aaaaaaaa-0000-4000-8000-000000000001', note: 10, texte: 'Je gagne une heure par jour.', accord: true, prenom: 'Lina', at: '2026-11-28T10:00:00Z', choisi: true },
  { id: 'aaaaaaaa-0000-4000-8000-000000000002', note: 7, texte: 'Bien, mais les e-mails sont longs à relier.', accord: false, prenom: null, at: '2026-11-27T10:00:00Z', choisi: false },
  { id: 'aaaaaaaa-0000-4000-8000-000000000003', note: 9, texte: '', accord: true, prenom: 'Karim', at: '2026-11-25T10:00:00Z', choisi: false } ] };

async function ouvrir(nav, { W = 390, sombre = false, avis = DEMANDER, tab = 'journee', proprio = false }) {
  const posts = [];
  const o = await H.ouvrir(nav, { PORT, W, sombre, tab, base: { lignes: [H.MAIN({ ...dejaVus(), vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: H.iso(1), at: H.iso(1) }, vrm_je_vends: { choix: 'sneakers', at: H.iso(1) }, vrm_configuration: { etat: 'fait', at: H.iso(1), statut: null, version: 1 } }), { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } }], comptes: H.COMPTE, panne: null },
    api: (u) => (/mode=avis/.test(u) ? (/vue=tous/.test(u) ? { body: LISTE } : avis === null ? { status: 503, body: { ok: false } } : { body: avis })
      : /mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: proprio, configure: true, actif: true, acces: true, statut: 'active' } } : null) });
  o.pg.on('request', (q) => { if (/mode=avis/.test(q.url()) && q.method() === 'POST') { try { posts.push(JSON.parse(q.postData() || '{}')); } catch (_) {} } });
  return { ...o, posts };
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── W1 la question');
    for (const [W, sombre] of [[390, false], [390, true], [1512, false]]) {
      await essaie(`question ${W}${sombre ? ' sombre' : ''}`, async () => {
        const o = await ouvrir(nav, { W, sombre });
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-avis-question]')), 20000);
        await o.pg.locator('[data-avis-question]').scrollIntoViewIfNeeded().catch(() => {});
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-avis-question]'); const b = [...c.querySelectorAll('[data-avis-note]')]; return { n: b.length, h: Math.min(...b.map((x) => x.getBoundingClientRect().height)), w: Math.min(...b.map((x) => x.getBoundingClientRect().width)), texte: c.innerText.replace(/\s+/g, ' ') }; });
        dit(vu && r.n === 11 && r.h >= 44 && r.w >= 40 && /recommanderais VRM/.test(r.texte), `${W} px : « Tu recommanderais VRM ? », 11 notes, cibles ${r.h}×${r.w} px`, r.texte);
        dit((await deborde(o.pg)) <= 0, '  rien ne déborde');
        await capture(o.pg, `avis-question-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.pg.click('[data-avis-note="9"]'); await o.pg.waitForTimeout(200);
        const det = await o.pg.evaluate(() => ({ texte: !!document.querySelector('[data-avis-texte]'), accord: !!document.querySelector('[data-avis-accord]'), prenom: !!document.querySelector('[data-avis-prenom]'), choisie: document.querySelector('[data-avis-note="9"]').getAttribute('aria-checked') }));
        dit(det.texte && det.accord && !det.prenom && det.choisie === 'true', '  la note choisie ouvre le champ facultatif et la case de l’accord (prénom caché tant qu’elle est décochée)', JSON.stringify(det));
        if (W === 390 && !sombre) {
          await o.pg.fill('[data-avis-texte]', 'Je gagne du temps chaque matin.');
          await o.pg.click('[data-avis-accord]'); await o.pg.waitForTimeout(150);
          await o.pg.fill('[data-avis-prenom]', 'Lina');
          await capture(o.pg, 'avis-details-390-clair');
          await o.pg.click('[data-avis-envoyer]'); await o.pg.waitForTimeout(700);
          const p = o.posts.find((x) => x.action === 'repondre');
          dit(p && p.note === 9 && p.accordPrenom === true && p.prenom === 'Lina' && /temps/.test(p.texte), '  « Envoyer » : la note, le texte, l’accord et le prénom', JSON.stringify(o.posts));
          dit(!!(await o.pg.$('[data-avis-question="merci"]')), '  « Merci pour ton avis »');
        }
        dit(!o.journal.erreurs.length, '  aucune erreur de page', o.journal.erreurs.join(' | '));
        await o.ctx.close();
      });
    }
    await essaie('sans accord', async () => {
      const o = await ouvrir(nav, {});
      await H.attendre(o.pg, async () => !!(await o.pg.$('[data-avis-question]')), 20000);
      await o.pg.click('[data-avis-note="3"]'); await o.pg.click('[data-avis-envoyer]'); await o.pg.waitForTimeout(600);
      const p = o.posts.find((x) => x.action === 'repondre');
      dit(p && p.note === 3 && p.accordPrenom === false && p.prenom === '', 'case décochée : aucun prénom ne part', JSON.stringify(p));
      await o.ctx.close();
    });
    console.log('\n── W2/W3');
    for (const [nom, avis] of [['pas demandé', { ok: true, demander: false, plusTardPossible: false, mien: null }], ['serveur muet', null]]) {
      await essaie(nom, async () => {
        const o = await ouvrir(nav, { avis });
        await o.pg.waitForTimeout(9000);
        dit(!(await o.pg.$('[data-avis-question]')), `${nom} : aucune carte`);
        await o.ctx.close();
      });
    }
    await essaie('plus tard', async () => {
      const o = await ouvrir(nav, { W: 1512 });
      await H.attendre(o.pg, async () => !!(await o.pg.$('[data-avis-fermer]')), 20000);
      await o.pg.locator('[data-avis-fermer]').scrollIntoViewIfNeeded().catch(() => {});
      await o.pg.click('[data-avis-fermer]'); await o.pg.waitForTimeout(700);
      dit(o.posts.some((x) => x.action === 'plus-tard') && !(await o.pg.$('[data-avis-question]')), '« × » : « plus tard » posté, la carte part', JSON.stringify(o.posts));
      await o.ctx.close();
    });
    console.log('\n── W4 le propriétaire');
    for (const [W, sombre] of [[390, false], [1512, true]]) {
      await essaie('propriétaire ' + W, async () => {
        const o = await ouvrir(nav, { W, sombre, tab: 'settings', proprio: true });
        await H.attendre(o.pg, async () => !!(await o.pg.$('[data-reglage-avis-clients]')), 20000);
        // La rubrique « Aide » d'abord (son libellé), puis l'entrée « Avis des clients ».
        await o.pg.locator('[data-categorie-ouvrir="aide"]').first().click().catch(() => {});
        await o.pg.waitForTimeout(500);
        await o.pg.locator('[data-reglage-avis-clients]:visible').first().scrollIntoViewIfNeeded().catch(() => {});
        await o.pg.locator('[data-reglage-avis-clients]:visible').first().click().catch(() => {});
        const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-avis-proprio="3"]')), 12000);
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-avis-proprio]'); if (!c) return null; return { nps: c.getAttribute('data-avis-nps'), inters: c.querySelectorAll('[data-avis-choisi]').length, sans: c.querySelectorAll('[data-avis-accord="0"]').length, texte: c.innerText.replace(/\s+/g, ' ') }; });
        dit(vu && r && r.inters === 2 && r.sans === 1 && /Lina/.test(r.texte) && !/aaaaaaaa-/.test(r.texte), `${W} px : 3 avis, « Afficher » seulement sur les 2 avec accord, aucun identifiant`, r && r.texte);
        const visible = await o.pg.locator('[data-avis-proprio]').first().isVisible().catch(() => false);
        dit(visible, '  le panneau est VISIBLE à l’écran');
        await o.pg.locator('[data-avis-proprio]').first().scrollIntoViewIfNeeded().catch(() => {});
        await capture(o.pg, `avis-proprio-${W}-${sombre ? 'sombre' : 'clair'}`);
        await o.ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log('\n  captures :'); for (const c of captures) console.log('   ' + c);
    console.log(`\n${ko ? '❌' : '✅'} banc avis-clients : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
