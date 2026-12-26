require('./_porte-banc.cjs');
// (7 déc., accueil-parfait) Le chemin d'un nouveau client, de bout en bout, à 390 px et 1512 px.
// « Tout doit être parfait, il va y avoir aucun bug » (Julien). Vraie app (dist/), vraie page du lien
// (public/), faux service d'authentification à la FORME de Supabase Auth : aucun compte réel.
//   A  Accueil : aucun vert (#5BD68F, retiré le 5 déc. : vert = hausse seule), les deux prix exacts,
//      aucune ponctuation française (? ! : ;) rejetée seule en début de ligne, aucun débordement.
//   B  Connexion dans les cinq langues : un refus anglais inconnu du serveur et une coupure réseau
//      se disent dans la langue de VRM (avant : l'anglais brut de GoTrue).
//   C  Lien de récupération expiré dans les cinq langues (l= de l'e-mail) : la page parle la langue
//      du lien, propose le nouvel e-mail ; bouton plein lisible la nuit (contraste ≥ 4,5).
// BANC_DIST=<autre dist/> et VRM_RECUPERATION_ROOT=<autre public/> rejouent le banc sur un autre arbre.
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium } = require('playwright');
// (21 déc., train 7) Les prix des offres, LUS de la source unique (api/_lib/plan-offres.js) — jamais recopiés ici : le banc
// exigeait « 20 € et 25 € » (19 déc.) alors que Julien a fixé le 20 déc. Une plateforme 15 € / Toutes les plateformes 20 €.
const PX = require('./_prix-offres.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PUBLIC = process.env.VRM_RECUPERATION_ROOT || path.join(__dirname, '..', '..', 'public');
const CAPTURES = process.env.BANC_CAPTURES || path.join(__dirname, 'captures', 'accueil-parfait');
const SB = 'https://projet.supabase.co';
const LARGEURS = [390, 1512];

// Ce que chaque langue doit dire (recopié ici exprès : le banc juge l'arbre servi, il ne lui emprunte rien).
const ATTENDU = {
  fr: { inconnu: 'Ça n’a pas marché', reseau: 'Pas de connexion au serveur', expire: 'Ce lien a expiré', renvoi: 'M’envoyer un nouvel e-mail', exemple: 'toi@exemple.fr' },
  en: { inconnu: 'That didn’t work', reseau: 'Can’t reach the server', expire: 'This link has expired', renvoi: 'Send me a new email', exemple: 'you@example.com' },
  es: { inconnu: 'No ha funcionado', reseau: 'No hay conexión con el servidor', expire: 'Este enlace ha caducado', renvoi: 'Enviarme un correo nuevo', exemple: 'tu@ejemplo.es' },
  it: { inconnu: 'Non ha funzionato', reseau: 'Nessuna connessione al server', expire: 'Questo link è scaduto', renvoi: 'Inviami una nuova e-mail', exemple: 'tu@esempio.it' },
  de: { inconnu: 'Das hat nicht geklappt', reseau: 'Keine Verbindung zum Server', expire: 'Dieser Link ist abgelaufen', renvoi: 'Neue E-Mail senden', exemple: 'du@beispiel.de' },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp4': 'video/mp4' };
const serveur = (racine, index) => http.createServer((req, res) => {
  let f = new URL(req.url, 'http://x').pathname; if (f === '/') f = index;
  const p = path.join(racine, f);
  if (!p.startsWith(racine) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(fs.readFileSync(p));
});
const ecouter = async (s) => { await new Promise((r) => s.listen(0, '127.0.0.1', r)); return 'http://127.0.0.1:' + s.address().port; };

(async () => {
  fs.mkdirSync(CAPTURES, { recursive: true });
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('✗ dist/ absent : lance `npm run build` d’abord'); process.exit(1); }
  const sApp = serveur(DIST, '/index.html'), sRecup = serveur(PUBLIC, '/recuperation.html');
  const app = await ecouter(sApp), recup = await ecouter(sRecup);
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : '/opt/pw-browsers/chromium'), args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const rapport = []; let rouges = 0;
  const cas = async (nom, fn) => {
    try { await fn(); rapport.push('✓ ' + nom); }
    catch (e) { rouges++; rapport.push('✗ ' + nom + ' — ' + String(e.message || e).split('\n')[0]); }
  };
  const contexte = (largeur, opts = {}) => nav.newContext({ viewport: { width: largeur, height: largeur < 900 ? 844 : 950 }, deviceScaleFactor: 1, colorScheme: 'dark', locale: 'fr-FR', ...opts });

  // ── A. L'accueil ────────────────────────────────────────────────────────────────────────────
  for (const largeur of LARGEURS) await cas(`A accueil ${largeur} px : ardoise, prix exacts, ponctuation tenue, rien ne déborde`, async () => {
    const ctx = await contexte(largeur); const page = await ctx.newPage(); const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(app + '/api/')) return r.fulfill({ json: {} }); if (u.startsWith(SB)) return r.fulfill({ json: [] }); return u.startsWith(app + '/') ? r.continue() : r.abort(); });
    await page.goto(app + '/'); await page.locator('.av').first().waitFor();
    // Tout faire apparaître (les sections se révèlent au défilement), FAQ ouverte.
    for (let y = 0, h = await page.evaluate(() => document.body.scrollHeight); y < h; y += 500, h = await page.evaluate(() => document.body.scrollHeight)) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(25); }
    await page.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.av details').forEach((d) => { d.open = true; }); });
    await page.waitForTimeout(250);
    // (7 déc., accueil-design) En tranches de 8 000 px au plus : au-delà de 8 192 px, le rendu logiciel du banc répète le
    // haut de la page dans une capture « pleine page » (la page semblait « se répéter » ; elle ne se répète pas).
    const hauteurPage = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0, k = 1; y < hauteurPage; y += 8000, k++) await page.screenshot({ path: path.join(CAPTURES, `accueil-${largeur}${k > 1 ? '-' + k : ''}.png`), fullPage: true, clip: { x: 0, y, width: largeur, height: Math.min(8000, hauteurPage - y) } });
    const m = await page.evaluate(() => {
      const VERT = 'rgb(91, 214, 143)'; const verts = [];
      for (const el of document.querySelectorAll('.av, .av *')) {
        for (const pseudo of [null, '::before', '::after']) {
          const s = getComputedStyle(el, pseudo);
          if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
          for (const k of ['color', 'backgroundColor', 'borderTopColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'boxShadow', 'backgroundImage'])
            if (String(s[k]).includes(VERT) && !(k === 'outlineColor' && s.outlineStyle === 'none') && !(k.startsWith('border') && parseFloat(s[k.replace('Color', 'Width')]) === 0)) verts.push(`${el.className || el.tagName}${pseudo || ''}.${k}`);
        }
      }
      // Ponctuation haute du français rejetée seule en tête de ligne : son rectangle est sur une autre
      // ligne que le dernier caractère visible avant elle.
      const orphelines = []; const tw = document.createTreeWalker(document.querySelector('.av') || document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const t = n.data; if (!n.parentElement || !n.parentElement.getClientRects().length) continue;
        for (let i = 1; i < t.length; i++) {
          if (!'?!:;»'.includes(t[i])) continue;
          let j = i - 1; while (j >= 0 && /\s/.test(t[j])) j--; if (j < 0 || j === i - 1) continue;
          const r1 = document.createRange(); r1.setStart(n, j); r1.setEnd(n, j + 1);
          const r2 = document.createRange(); r2.setStart(n, i); r2.setEnd(n, i + 1);
          const a = r1.getBoundingClientRect(), b = r2.getBoundingClientRect();
          if (a.height && b.height && b.top > a.top + a.height / 2) orphelines.push(t.slice(Math.max(0, j - 25), i + 1).replace(/\s+/g, ' '));
        }
      }
      const texte = document.body.innerText.replace(/\s+/g, ' ');
      return { verts: [...new Set(verts)].slice(0, 8), orphelines, deborde: document.documentElement.scrollWidth - innerWidth, offres: [...document.querySelectorAll('.av [data-offre][data-prix-offre]')].map((e) => [e.getAttribute('data-offre'), e.getAttribute('data-prix-offre'), (e.innerText || '').replace(/\s+/g, ' ')]),
        texte };
    });
    // (21 déc.) Les cartes des offres : Gratuit, Extension et Tout VRM (`pro`), chacune AU prix de la source, écrit sur la carte.
    const carte = (cle, P) => { const c = m.offres.find(([k]) => k === cle); return !!c && c[1] === P.virgule && new RegExp(`${P.motif}\\s?€`).test(c[2]); };
    // (23 déc., train app 6 — grille 10 / 20 / 25 €, choix A) Quatre cartes : la 4ᵉ (24,99 €, toutes les plateformes) est au prix de la source.
    // (24 déc., ebay-lancement) Le « bientôt » de cette carte suit la SOURCE UNIQUE des plateformes ouvertes (PX.EBAY_OUVERT,
    // api/_lib/plateformes-ouvertes.js) : eBay fermé ⇒ la carte dit « bientôt » (elle ne se paie pas encore) ; eBay ouvert à tous
    // ⇒ les textes « eBay bientôt » tombent (forme `@ebayOuvert`, garde audit-ebay-ouverture-textes.cjs) et la carte NE dit PLUS « bientôt ».
    const txtIllimite = (m.offres.find(([k]) => k === 'illimite') || [])[2] || '';
    m.illimite = carte('illimite', PX.ILLIMITE) && (PX.EBAY_OUVERT ? !/bient[ôo]t/i.test(txtIllimite) : /bient[ôo]t/i.test(txtIllimite));
    m.solo = carte('extension', PX.EXTENSION) && new RegExp(`${PX.EXTENSION.motif}\\s?€`).test(m.texte) && m.offres.length === 4 && m.illimite;
    m.pro = carte('pro', PX.PRO) && new RegExp(`${PX.PRO.motif}\\s?€`).test(m.texte);
    assert.deepEqual(m.verts, [], 'du vert peint sur l’accueil (5 déc. : ardoise, vert = hausse seule)');
    assert.deepEqual(m.orphelines, [], 'ponctuation seule en début de ligne : ' + JSON.stringify(m.orphelines));
    assert.ok(m.deborde <= 0, `la page déborde de ${m.deborde} px`);
    assert.ok(m.solo && m.pro, `les prix exacts (${PX.EXTENSION.virgule} €, ${PX.PRO.virgule} €, ${PX.ILLIMITE.virgule} € ${PX.EBAY_OUVERT ? 'sans « bientôt » (eBay ouvert)' : '« bientôt »'}, api/_lib/plan-offres.js) — cartes lues : ${JSON.stringify(m.offres.map(([k, p, t]) => [k, p, k === 'illimite' ? t.slice(0, 160) : '']))}`);
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  // ── B. La connexion dans les cinq langues ─────────────────────────────────────────────────────
  for (const [langue, largeur] of [['fr', 390], ['en', 1512], ['es', 390], ['it', 1512], ['de', 390], ['de', 1512]]) await cas(`B connexion ${langue} ${largeur} px : refus inconnu et coupure réseau dans la langue`, async () => {
    const A = ATTENDU[langue];
    const ctx = await contexte(largeur); const page = await ctx.newPage(); const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((l) => { try { localStorage.setItem('vrm_langue', JSON.stringify(l)); } catch (_) {} }, langue);
    let tour = 0;
    await page.route('**/*', (r) => {
      const u = r.request().url();
      if (u.includes('/auth/v1/token')) { tour++; return tour === 1 ? r.fulfill({ status: 422, json: { code: 422, error_code: 'unexpected_failure', msg: 'Database error querying schema' } }) : r.abort('internetdisconnected'); }
      if (u.includes('/auth/v1/settings')) return r.fulfill({ json: { external: { google: false, discord: false }, mailer_autoconfirm: false } });
      if (u.includes('/rest/v1/')) return r.fulfill({ json: [] });
      if (u.startsWith(app + '/api/')) return r.fulfill({ json: {} });
      return u.startsWith(app + '/') ? r.continue() : r.abort();
    });
    await page.goto(app + '/?connexion');
    const email = page.locator('[data-connexion] input[type=email]'); await email.waitFor();
    await page.waitForFunction((l) => document.documentElement.lang === l, langue, { timeout: 8000 });
    await page.waitForTimeout(150);
    await email.fill('client@exemple.test');
    await page.locator('[data-connexion] input[type=password]').first().fill('Secret123');
    const envoyer = () => page.evaluate(() => document.querySelector('[data-connexion] form').requestSubmit());
    const alerte = page.locator('#vrm-cx-erreur');
    await envoyer(); await alerte.waitFor();
    const t1 = await alerte.innerText();
    assert.ok(t1.includes(A.inconnu), `refus inconnu : « ${t1} »`);
    assert.ok(!/Database error|schema/i.test(t1), 'l’anglais brut du serveur à l’écran');
    await page.waitForFunction(() => !document.querySelector('[data-connexion] form button[type=submit]')?.disabled);
    await envoyer();
    await page.waitForFunction((x) => (document.querySelector('#vrm-cx-erreur')?.innerText || '').includes(x), A.reseau, { timeout: 8000 })
      .catch(async () => { throw new Error(`coupure réseau : « ${await alerte.innerText()} »`); });
    await page.screenshot({ path: path.join(CAPTURES, `connexion-${langue}-${largeur}.png`), fullPage: largeur < 900 });
    // L'exemple d'adresse du champ, dans la langue (avant : « Email » partout).
    assert.equal(await email.getAttribute('placeholder'), A.exemple, 'le champ e-mail dans la langue');
    assert.equal(tour, 2, 'un envoi par geste');
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  // ── C. Le lien de récupération expiré, dans la langue de l'e-mail ───────────────────────────────
  for (const [langue, largeur] of [['fr', 390], ['en', 1512], ['es', 390], ['it', 1512], ['de', 390], ['de', 1512]]) await cas(`C lien expiré ${langue} ${largeur} px : la langue du lien, le nouvel e-mail, bouton lisible la nuit`, async () => {
    const A = ATTENDU[langue];
    const ctx = await contexte(largeur, { locale: 'en-US' }); const page = await ctx.newPage(); const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.addInitScript(() => { try { localStorage.setItem('vrm_lien_demande', String(Date.now())); } catch (_) {} });
    await page.route('**/*', (r) => {
      const u = r.request().url();
      if (u.startsWith(recup + '/api/compte')) return r.fulfill({ json: { ok: true, url: SB, cle: 'publique-banc' } });
      if (u.startsWith(SB + '/auth/v1/verify')) return r.fulfill({ status: 403, json: { code: 403, error_code: 'otp_expired', msg: 'Email link is invalid or has expired' } });
      if (u.startsWith(SB)) return r.fulfill({ json: {} });
      return u.startsWith(recup + '/') ? r.continue() : r.abort();
    });
    await page.goto(`${recup}/recuperation.html#token_hash=abcdefghijklmnopqrstuvwxyz0123456789&type=recovery&l=${langue}`);
    await page.waitForFunction((x) => document.body.innerText.includes(x), A.expire, { timeout: 8000 })
      .catch(async () => { throw new Error(`pas dans la langue du lien : « ${(await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 120)} »`); });
    assert.equal(await page.evaluate(() => document.documentElement.lang), langue);
    const bouton = page.locator('button.r-primaire:visible', { hasText: A.renvoi });
    assert.equal(await bouton.count(), 1, 'le bouton du nouvel e-mail, dans la langue');
    const contraste = await bouton.evaluate((b) => {
      const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = ([r, g, bl]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
      const s = getComputedStyle(b); let fond = s.backgroundColor;
      for (let e = b; e && /rgba\(0, 0, 0, 0\)|transparent/.test(fond); e = e.parentElement) fond = getComputedStyle(e).backgroundColor;
      const a = lum(rgb(s.color)), c = lum(rgb(fond));
      return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
    });
    assert.ok(contraste >= 4.5, `bouton plein illisible la nuit (contraste ${contraste.toFixed(2)})`);
    const cadre = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(cadre <= 0, `la page déborde de ${cadre} px`);
    await page.screenshot({ path: path.join(CAPTURES, `recuperation-expire-${langue}-${largeur}.png`), fullPage: true });
    assert.deepEqual(erreurs, []);
    await ctx.close();
  });

  await nav.close(); sApp.close(); sRecup.close();
  console.log(rapport.join('\n'));
  console.log(rouges ? `\n✗ accueil-parfait : ${rouges} rouge(s)` : `\n✓ accueil-parfait : ${rapport.length} cas — captures dans ${CAPTURES}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
