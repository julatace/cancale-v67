require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHANGER SON MOT DE PASSE : LE CODE PAR E-MAIL » (O1 de #2148 ; banc et « Renvoyer le code » le 19 déc.)
//  L'app RENDUE (vrai `dist/`, vendeur inventé de nouveau-vendeur.cjs) et un faux GoTrue. 390 px tactile et
//  1512 px, clair et sombre. Jugé par `data-*` et par les REQUÊTES, jamais par un libellé.
//   R1 un mot de passe trop court ne part pas : ni code demandé, ni PUT.
//   R2 un bon mot de passe ⇒ UN `GET /reauthenticate` (Bearer), aucun PUT ; le champ du code (`[data-mdp-code]`)
//      et « Renvoyer le code » (`data-reauth-renvoyer`) GRISÉ ~60 s, 44 px.
//   R3 un code faux ⇒ PUT { password, nonce } refusé, on reste sur le code, une alerte, AUCUN nouvel envoi ;
//      phrase et alerte sans « tnum » (« e-mail » non élargi).
//   R4 60 s plus tard (horloge avancée) « Renvoyer » se rallume ; SON toucher ⇒ exactement UN nouvel envoi, regrisé.
//   R5 le bon code ⇒ PUT { password, nonce }, la feuille se ferme.
//  `SHOTS=dossier` : une capture par étape (à REGARDER). `LARGEURS`, `THEMES`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const NV = require('./nouveau-vendeur.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const CODE = '482913';

(async () => {
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const tag = `${W}-${theme}`;
      const { ctx, pg } = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: JSON.parse(JSON.stringify(NV.JEU_LIGNES)), comptes: NV.JEU_COMPTES }, tab: 'settings' });
      const puts = [], envois = [];
      // Le faux GoTrue de CE banc (Playwright prend la DERNIÈRE route en premier).
      await pg.route('**/auth/v1/reauthenticate**', (r) => { envois.push(r.request().headers().authorization || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
      // L'identifiant de la session du banc (le PUT doit rendre CE compte).
      const uid = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_session')).user.id; } catch (_) { return ''; } });
      await pg.route('**/auth/v1/user**', (r) => {
        const q = r.request();
        if (q.method() !== 'PUT') return r.fallback();
        const b = JSON.parse(q.postData() || '{}'); puts.push(b);
        // « Secure password change » allumé : sans code, refusé.
        if (!b.nonce) return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'reauthentication_needed', msg: 'Password update requires reauthentication' }) });
        if (b.nonce !== CODE) return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 400, error_code: 'reauthentication_not_valid', msg: 'Requires a valid nonce' }) });
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: uid, email: 'nouvelle.vendeuse@exemple.test' }) });
      });
      await pg.clock.install();   // le temps coule normalement ; R4 l'avance de 65 s
      await pg.goto(`http://localhost:${NV.PORT}/?tab=settings&vue=compte`, { waitUntil: 'domcontentloaded' }); await attendre(1800);
      // Réglages → (Mon compte) → Connexion et sécurité → « Changer mon mot de passe » (par les data-*).
      const visible = (sel) => pg.locator(sel + ':visible').first();
      const ligneMdp = '[data-reglage-id="motdepasse"]', sousPage = '[data-sous-ouvrir="connexion-securite"]', categorie = '[data-categorie-ouvrir="compte"]';
      await pg.locator(`${ligneMdp}:visible, ${sousPage}:visible, ${categorie}:visible`).first().waitFor({ timeout: 15000 }).catch(() => {});
      if (!(await visible(ligneMdp).count()) && !(await visible(sousPage).count()) && await visible(categorie).count()) { await visible(categorie).click().catch(() => {}); await visible(sousPage).waitFor({ timeout: 8000 }).catch(() => {}); }
      if (!(await visible(ligneMdp).count()) && await visible(sousPage).count()) { await visible(sousPage).click().catch(() => {}); }
      await visible(ligneMdp).click({ timeout: 10000 }).catch((e) => dit(false, `${tag} : la ligne « motdepasse » se touche`, e.message.split('\n')[0]));
      const champ = pg.locator('[data-feuille-compte="pw"] input[type=password]');
      await champ.waitFor({ timeout: 10000 }).catch(() => {});
      const feuille = '[data-feuille-compte="pw"]';
      // Le bouton principal de la feuille (« Recevoir le code », puis « Enregistrer ») : le dernier de sa rangée.
      const principal = () => pg.locator(`${feuille} button`).filter({ hasText: /Recevoir|Enregistrer/ }).last().click({ timeout: 8000 });
      const nAlertes = () => pg.locator(`${feuille} [role=alert]`).count();
      const renvoyer = async () => pg.locator('[data-reauth-renvoyer]').evaluate((b) => ({ off: b.disabled || b.getAttribute('aria-disabled') === 'true', n: b.getAttribute('data-reauth-renvoyer'), h: Math.round(b.getBoundingClientRect().height) })).catch(() => null);
      const champCode = `${feuille} [data-mdp-code] input`;

      // R1
      await champ.fill('abc12345', { timeout: 10000 }).catch(() => {});
      await principal().catch(() => {}); await attendre(500);
      dit(puts.length === 0 && envois.length === 0 && (await nAlertes()) === 1, `R1 ${tag} : 8 signes ⇒ refusé à l'écran, ni code ni PUT`, JSON.stringify({ puts, envois: envois.length }));

      // R2
      await champ.fill('cancale2026', { timeout: 10000 }).catch(() => {});
      await principal().catch(() => {});
      await pg.locator(champCode).waitFor({ timeout: 10000 }).catch(() => {});
      const r2 = await renvoyer();
      dit(envois.length === 1 && /^Bearer /.test(envois[0]) && puts.length === 0 && (await pg.locator(champCode).count()) === 1,
        `R2 ${tag} : un code demandé (Bearer), aucun PUT, le champ du code est là`, JSON.stringify({ puts, envois: envois.length }));
      dit(!!r2 && r2.off === true && Number(r2.n) > 50 && r2.h >= 44, `R2 ${tag} : « Renvoyer le code » grisé ~60 s, 44 px`, JSON.stringify(r2));
      await capture(pg, `reauth-${tag}-code`);

      // R3
      await pg.fill(champCode, '000000', { timeout: 5000 }).catch(() => {});
      await principal().catch(() => {}); await attendre(800);
      dit(puts.length === 1 && puts[0].nonce === '000000' && puts[0].password === 'cancale2026' && envois.length === 1 && (await pg.locator(champCode).count()) === 1 && (await nAlertes()) === 1,
        `R3 ${tag} : code faux ⇒ on reste sur le code, une alerte, AUCUN nouvel envoi`, JSON.stringify({ puts, envois: envois.length }));
      const polices = await pg.evaluate((f) => { const st = (el) => el ? getComputedStyle(el) : null; const t = st(document.querySelector(`${f} [data-mdp-code] [role=status]`)), a = st(document.querySelector(`${f} [role=alert]`)), r = st(document.querySelector('[data-reauth-renvoyer]'));
        const j = (x) => x && (x.fontFeatureSettings + '|' + x.fontVariantNumeric); return { texte: j(t), alerte: j(a), renvoyer: j(r) }; }, feuille);
      dit(['texte', 'alerte', 'renvoyer'].every((k) => polices[k] && !/tnum|tabular/.test(polices[k])), `R3 ${tag} : phrase, alerte et « Renvoyer » sans tnum (« e-mail » non élargi)`, JSON.stringify(polices));
      await capture(pg, `reauth-${tag}-faux`);

      // R4
      await attendre(1500);
      dit(envois.length === 1, `R4 ${tag} : rien ne se renvoie tout seul`, String(envois.length));
      await pg.clock.fastForward('01:05'); await attendre(600);
      const r4a = await renvoyer();
      await pg.locator('[data-reauth-renvoyer]').click({ timeout: 5000 }).catch(() => {}); await attendre(800);
      const r4b = await renvoyer();
      dit(!!r4a && r4a.off === false && envois.length === 2 && !!r4b && r4b.off === true && Number(r4b.n) > 50,
        `R4 ${tag} : après 60 s « Renvoyer » se rallume ; SON toucher ⇒ un seul nouvel envoi, regrisé`, JSON.stringify({ r4a, r4b, envois: envois.length }));

      // R5
      await pg.fill(champCode, CODE, { timeout: 5000 }).catch(() => {});
      await principal().catch(() => {});
      await pg.locator(feuille).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
      const dernier = puts[puts.length - 1] || {};
      dit(dernier.nonce === CODE && dernier.password === 'cancale2026' && envois.length === 2 && (await pg.locator(feuille).count()) === 0, `R5 ${tag} : le bon code ⇒ PUT { password, nonce }, la feuille se ferme`, JSON.stringify(dernier));
      await ctx.close();
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\n❌ reauth-mdp : ${ko} rouge(s)` : '\n✅ reauth-mdp : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
