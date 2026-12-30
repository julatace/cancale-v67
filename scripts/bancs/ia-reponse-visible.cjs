// ════════════════════════════════════════════════════════════════════════
//  BANC « L'IA RÉPOND SEULEMENT AUX VRAIES QUESTIONS, ET ÇA SE VOIT » (<besoin-reponse-regle>, 30 déc.)
//  Julien : « Les messages doivent être vraiment envoyés lorsque les personnes ont des questions ».
//  Le VRAI vrm-badge.js + vrm-ui.js (harnais de grand-panneau.cjs), onglet Messages, carte « L'IA répond à tes messages ».
//  Le journal servi a la FORME que `raTick` écrit (décisions : pseudo, question, texte, état, raison — valeurs inventées) :
//   camille.b « Elles taillent comment ? » ⇒ prévue, puis ENVOYÉE (la question, puis la réponse) ;
//   tom_92 « Bonjour ! » ⇒ sautée, « Pas de vraie question : rien n'est parti », aucune réponse.
//   I1 la rangée de camille.b montre SA question et la réponse ; prévue puis « Envoyée » ;
//   I2 la rangée de tom_92 montre « Bonjour ! », AUCUNE réponse, et le mot de la règle (`data-ir9-conv="saute"`) ;
//   I3 rien ne déborde ; aucune erreur de page.
//  BANC_VIDEO=<dossier> : la scène en vidéo (1440×900 et 390×844, sombre) + images clés.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const VIDEO = process.env.BANC_VIDEO || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
// (vidéo) le harnais ouvre son contexte : on lui passe `recordVideo` en enveloppant `nav.newContext`.
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
const T0 = Date.now(), MIN = 60000;
const Q1 = 'Bonjour, elles taillent comment ? Je fais du 42 d’habitude.', R1 = 'Bonjour camille.b, elles taillent normalement : prends ton 42 habituel.', Q2 = 'Bonjour !';
const MSG = [{ conv: '61001', qui: 'camille.b', texte: Q1, at: T0 - 2 * MIN, nonlu: true, photo: '' }, { conv: '61002', qui: 'tom_92', texte: Q2, at: T0 - 3 * MIN, nonlu: true, photo: '' }];
const L = Object.assign({}, LISTES, { messages: { lu: T0 - MIN, liste: MSG } });
const ia = (etat1, decal) => ({ ok: true, reglage: { actif: true }, enLigne: true, ia: 'disponible', decisions: [
  Object.assign({ id: 'r:61001:a', conv: '61001', pseudo: 'camille.b', titre: 'Nike Dunk Low Panda 42', question: Q1, texte: R1, geste: 'repondre', sorte: 'message', source: 'ia', at: T0 + decal - MIN }, etat1 === 'prevu' ? { etat: 'prevu', du: T0 + decal + 40000 } : etat1 === 'envol' ? { etat: 'envol', envolAt: T0 + decal } : { etat: 'fait', finAt: T0 + decal }),
  { id: 'q:61002:b', conv: '61002', pseudo: 'tom_92', question: Q2, texte: '', geste: 'rien', etat: 'saute', raison: 'pas_de_question_salutation', sorte: 'message', at: T0 + decal - 2 * MIN },
] });

(async () => {
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const o of [{ T: '1440', largeur: 1440, hauteur: 900 }, { T: '390', largeur: 390, hauteur: 844, mobile: true }].filter((x) => !process.env.BANC_TAILLES || process.env.BANC_TAILLES.split(',').includes(x.T))) {
    console.log('\n' + o.T);
    const vdir = VIDEO ? path.join(VIDEO, 'video-ia-' + o.T) : '';
    const nc = nav.newContext.bind(nav);
    const navV = Object.create(nav); navV.newContext = (opts) => nc(Object.assign({}, opts, vdir ? { recordVideo: { dir: vdir, size: { width: o.largeur, height: o.hauteur } } } : {}));
    const t = await ouvrir(navV, { scheme: 'dark', largeur: o.largeur, hauteur: o.hauteur, mobile: !!o.mobile, L, apparence: 'sombre' });
    try {
      // Le temps du banc avance d'un bond à chaque pas (la carte relit l'IA au plus toutes les 20 s) : `Date.now` décalé.
      await t.pg.evaluate(({ ia0 }) => {
        window.__decal = 0; const vrai = Date.now.bind(Date); Date.now = () => vrai() + window.__decal; window.__ia = ia0;
        const avant = window.chrome.runtime.sendMessage;
        window.chrome.runtime.sendMessage = (msg, cb) => { if (msg && msg.action === 'repondreAcheteurs') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(window.__ia))), 30); return; } if (msg && msg.action === 'iaJournal') { setTimeout(() => cb && cb({ ok: true, l: [], depuis: '' }), 0); return; } return avant(msg, cb); };
      }, { ia0: ia('prevu', 0) });
      const R = (fn, arg) => t.pg.evaluate(fn, arg);
      const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
      if (o.mobile) await t.pg.touchscreen.tap(b.x, b.y); else { await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); }
      await t.pg.waitForTimeout(600);
      const clic = async (sel) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(450); return f; };
      let fait = await clic('[data-onglet-b="messages"]');
      if (!fait && o.mobile) { await clic('[data-vx-plus]'); fait = await clic('[data-onglet-b="messages"]'); }
      dit(fait, 'l’onglet Messages s’ouvre');
      await t.pg.waitForTimeout(900);
      const lireC = () => R(() => {
        const r = document.getElementById('vrm-badge').shadowRoot, net = (s) => String(s || '').replace(/\s+/g, ' ').trim();
        const li = [...r.querySelectorAll('[data-ia29-liste] li')].map((e) => ({ k: e.getAttribute('data-ia29'), qui: net((e.querySelector('b') || {}).textContent), q: net((e.querySelector('[data-ia30-question]') || {}).textContent), rep: net((e.querySelector('[data-ia30-reponse]') || {}).textContent), mot: (e.querySelector('[data-ir9-conv]') || { getAttribute: () => '' }).getAttribute('data-ir9-conv'), motT: net((e.querySelector('[data-ir9-conv]') || {}).textContent) }));
        const c = r.querySelector('.ir9[data-ir9-etat]'), cb = c && c.getBoundingClientRect();
        const deb = cb ? [...c.querySelectorAll('*')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && (x.right > cb.right + 1 || x.left < cb.left - 1); }).map((e) => e.className).slice(0, 4) : ['pas de carte'];
        if (c) c.scrollIntoView({ block: 'start' });
        return { li, deb };
      });
      const cap = async (nom) => { if (!VIDEO) return; fs.mkdirSync(VIDEO, { recursive: true }); await t.pg.screenshot({ path: path.join(VIDEO, `ia-${o.T}-${nom}.png`) }); };
      const A = await lireC(); await cap('1-prevue');
      await t.pg.waitForTimeout(2200);
      // la réponse part (« en vol »), puis Vinted la confirme (« fait »)
      for (const [etat, nom] of [['envol', '2-envoi'], ['fait', '3-envoyee']]) {
        await R(({ x }) => { window.__decal += 25000; window.__ia = x; }, { x: ia(etat, 25000 * (etat === 'envol' ? 1 : 2)) });
        await clic('[data-onglet-b="messages"]'); await t.pg.waitForTimeout(700);
        await clic('[data-onglet-b="messages"]'); await t.pg.waitForTimeout(1600);
        if (nom === '3-envoyee') await cap(nom);
      }
      const B = await lireC();
      await t.pg.waitForTimeout(2200);
      const a1 = A.li.find((x) => x.qui === 'camille.b') || {}, b1 = B.li.find((x) => x.qui === 'camille.b') || {}, b2 = B.li.find((x) => x.qui === 'tom_92') || {};
      dit(a1.q === Q1 && a1.rep === R1 && a1.k === 'prochaine' && b1.q === Q1 && b1.rep === R1 && b1.mot === 'fait', 'I1 camille.b : SA question puis la réponse ; prévue, puis « Envoyée »', { a1, b1 });
      dit(b2.q === Q2 && !b2.rep && b2.mot === 'saute' && /Pas de vraie question/.test(b2.motT), 'I2 tom_92 « Bonjour ! » : aucune réponse, « Pas de vraie question : rien n’est parti »', b2);
      dit(!B.deb.length && !t.erreurs.length, 'I3 rien ne déborde, aucune erreur de page', { deb: B.deb, e: t.erreurs });
    } catch (e) { dit(false, 'banc planté : ' + String(e && e.stack || e).slice(0, 400)); }
    const v = t.pg.video();
    await t.ctx.close();
    if (v && VIDEO) { try { fs.copyFileSync(await v.path(), path.join(VIDEO, `anim-ia-${o.T}.webm`)); } catch (_) {} }
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} ia-reponse-visible : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
