// ════════════════════════════════════════════════════════════════════════
//  BANC « UNE VÉRIFICATION DE VINTED PENDANT SA NAVIGATION ORDINAIRE » (7 déc., ext. 5.565, revue des pastilles)
//
//  Avant : dès qu'un cadre DataDome s'affichait sur vinted.fr, le panneau se repliait et une pastille disait « fais-la
//  sur la page, VRM reprend seul », puis « Vérification faite : VRM reprend. » — même quand VRM n'avait RIEN en cours,
//  et cette pastille ne partait plus. Le VRAI vrm-badge.js + vrm-action.js + vrm-ui.js dans une FAUSSE page vinted.fr
//  (faux `chrome`, tout inventé, les fixtures du banc du grand panneau). On exige :
//   A. aucune action VRM : la vérification apparaît puis disparaît ⇒ ni repli, ni pastille, ni « VRM reprend » ;
//   B. une action VRM en cours (messages aux favoris) : le repli et la pastille (5.410.5, inchangés), puis
//      « Vérification faite » qui s'efface d'elle-même après quelques secondes.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu ; `--prouve` : mutations ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');

const RACINE = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const MUTATIONS = {
  'sans-action-parle': { f: 'vrm-badge.js', a: 'const la = verifPresente(), act = actionEnCoursV();', b: 'const la = verifPresente(), act = true;' },
  'faite-reste': { f: 'vrm-badge.js', a: "setTimeout(() => { if (etatV === 'faite') poserV(''); }, FAITE_MS);", b: '' },
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const M = MUTATIONS[m];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verif-sans-action-'));
    for (const f of fs.readdirSync(path.join(RACINE, 'vinted-sync-extension'))) { const p = path.join(RACINE, 'vinted-sync-extension', f); if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(tmp, f)); }
    const s = fs.readFileSync(path.join(tmp, M.f), 'utf8');
    if (!s.includes(M.a)) { console.log(`❌ mutation ${m} : motif introuvable`); rates++; continue; }
    fs.writeFileSync(path.join(tmp, M.f), s.split(M.a).join(M.b));
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { stdio: 'pipe', timeout: 600000, env: { ...process.env, BANC_EXT: tmp, BANC_CAPTURES: path.join(tmp, 'cap') } }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}

const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const ACTION = fs.readFileSync(path.join(EXT, 'vrm-action.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'verif-sans-action') : path.join(__dirname, 'captures', 'verif-sans-action');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
if (i0 < 0 || i1 < i0) { console.log('❌ fixtures du grand panneau introuvables'); process.exit(1); }
const { ouvrir } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir };')(BADGE, UI, LOGO, require);

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const etat = (pg) => pg.evaluate(() => {
  const h = document.getElementById('vrm-badge'), r = h.shadowRoot, p = r.querySelector('[data-verif-pastille]');
  const vu = !!(p && !p.hidden && p.getClientRects().length);
  return { replie: h.getAttribute('data-verif-replie'), pastille: vu ? { etat: p.getAttribute('data-verif'), t: p.textContent } : null };
});
const ajouter = (pg) => pg.evaluate(() => { const f = document.createElement('iframe'); f.id = 'dd'; f.src = 'https://geo.captcha-delivery.com/captcha/?banc=1'; f.style.cssText = 'position:fixed;top:120px;left:20px;width:340px;height:300px;border:0;z-index:1000;background:#e9eef3'; document.body.appendChild(f); });
const retirer = (pg) => pg.evaluate(() => { const f = document.getElementById('dd'); if (f) f.remove(); });

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  try {
    for (const [largeur, hauteur, mobile] of [[390, 844, true], [1280, 800, false]]) {
      for (const avecAction of [false, true]) {
        const T = `${largeur} px, ${avecAction ? 'action en cours' : 'aucune action'}`;
        console.log(`\n${T}`);
        const t = await ouvrir(nav, { largeur, hauteur, mobile });
        const pg = t.pg;
        await pg.evaluate(([act, avec]) => {
          window.__action = avec ? { actif: true, sorte: 'favoris', uid: '111', debut: Date.now() - 60000, maj: Date.now(), fait: 0, total: 15, item: { id: '500', titre: 'Nike Air Max 90 blanches 38', photo: '' } } : null;
          const avant = window.chrome.runtime.sendMessage;
          window.chrome.runtime.sendMessage = (msg, cb) => {
            if (msg && msg.from === 'vrm-action' && msg.action === 'etat') { setTimeout(() => cb && cb({ ok: true, action: window.__action ? JSON.parse(JSON.stringify(window.__action)) : null }), 0); return; }
            return avant(msg, cb);
          };
          const s = document.createElement('script'); s.textContent = act; document.documentElement.appendChild(s);
        }, [ACTION, avecAction]);
        await pg.waitForTimeout(800);
        if (avecAction) await pg.evaluate(() => { window.__action = Object.assign({}, window.__action, { verification: true, robot: true, robotAt: Date.now(), attente: 'verification', maj: Date.now() }); });
        await ajouter(pg);
        await pg.waitForTimeout(1500);
        let e = await etat(pg);
        await cap(pg, `pendant-${largeur}-${avecAction ? 'action' : 'rien'}`);
        if (!avecAction) dit(!e.replie && !e.pastille, `${T} : vérification de SA navigation ⇒ ni repli ni pastille`, JSON.stringify(e));
        else dit(e.replie === 'page' && e.pastille && e.pastille.etat === 'page', `${T} : vérification pendant l’action ⇒ repli et pastille (inchangé)`, JSON.stringify(e));
        await retirer(pg);
        await pg.waitForTimeout(1200);
        e = await etat(pg);
        if (!avecAction) dit(!e.replie && !e.pastille, `${T} : vérification disparue ⇒ aucun « VRM reprend »`, JSON.stringify(e));
        else dit(e.replie === 'faite' && e.pastille && e.pastille.etat === 'faite', `${T} : vérification disparue ⇒ « Vérification faite » dit`, JSON.stringify(e));
        await pg.waitForTimeout(7000);
        e = await etat(pg);
        await cap(pg, `apres-${largeur}-${avecAction ? 'action' : 'rien'}`);
        dit(!e.replie && !e.pastille, `${T} : 8 s plus tard, plus de pastille`, JSON.stringify(e));
        dit(!t.erreurs.length, `${T} : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc verif-sans-action : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
