require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
// ════════════════════════════════════════════════════════════════════════════
//  BANC « VÉRIFIE TON E-MAIL » — l'étape du code d'un nouveau compte (16 déc., onboarding).
//
//  Un nouveau crée son compte et reçoit un code à 6 chiffres. Avant, le code se tapait
//  dans une boîte au milieu du formulaire de connexion (cinq choses en concurrence, un
//  « Se connecter » plein dessous) et une faute de frappe disait « Lien expiré… colle le
//  PLUS RÉCENT ». Julien : « c'est horrible ; appuie-toi sur Apple ». Le banc joue la
//  vraie forme de GoTrue (403 `otp_expired` « Token has expired or is invalid ») et
//  exige, à 390 px tactile (sombre, clair) et 1512 px, en français ET en anglais :
//   A. une étape à part : [data-code-email], six cases, AUCUN « Se connecter », aucun
//      bouton plein ; le champ porte `autocomplete="one-time-code"` et `inputmode=numeric` ;
//   B. « Renvoyer dans 0:5x » se voit dès l'arrivée et se décompte (horloge avancée) ;
//      au bout, « Renvoyer le code » se touche et part (POST /resend) ;
//   C. cinq chiffres n'envoient rien ; le 6e envoie SEUL (POST /verify, token = les 6
//      chiffres) et la roue se voit PENDANT (requête tenue, §6.5) ;
//   D. code refusé : « code incorrect ou expiré » (pas « lien expiré »), les cases
//      encadrées gardent le code, aucune couleur rouge ; la frappe suivante repart de la
//      case 1 et la phrase part ;
//   E. un collage « 482 917 » remplit les six cases et envoie ; l'effacement recule ;
//   F. le code juste ouvre l'app ; aucune erreur JavaScript.
//   K. (31 déc.) un code de 6 chiffres (Supabase en envoie encore 6) part seul : tapé, après 1,2 s ; rempli d'un coup, aussitôt ;
//      un code à 8 tapé ne part jamais avant son 8e chiffre.
//  Mutations : BANC_MUTATION=pas-auto (le 6e chiffre n'envoie plus), =rouge (l'erreur en
//  rouge), =lien (l'ancien message), =tnum (le trait d'union élargi) doivent faire rougir le banc.
//  Usage : npm run build ; BANC_PORT=6411 node scripts/bancs/inscription-code-faux.cjs
// ════════════════════════════════════════════════════════════════════════════
// (31 déc., CI du lancement) La porte des bancs : depuis le 18 déc. (CHOIX_LANGUE_OUVERT = false) VRM s'affiche en français seul,
//   et les vues « en » de ce banc (né le 16 déc.) lisaient le français. `_porte-banc.cjs` ouvre les cinq langues (`__vrmBancLangues`)
//   comme pour tout banc qui juge une traduction ; ce banc sert lui-même /auth/v1 et garde sa session.
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6411;
// (20 déc., codes-anti-robot) La longueur vient de LA règle (src/codeEmail/regle.js) : aucun « 6 » écrit en dur.
const N = Number((fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'codeEmail', 'regle.js'), 'utf8').match(/export const LONGUEUR_CODE = (\d+)/) || [])[1]) || 6;
const DEBUT = '1234567890'.slice(0, N - 1), FAUX = DEBUT + '9';
const SORTIE = process.env.BANC_SORTIE || path.join(require('os').tmpdir(), 'banc-inscription-code');
const MUTATION = process.env.BANC_MUTATION || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const UID = '99999999-8888-7777-6666-555555555555', EMAIL = 'lea@exemple.test';
const TEXTES = {
  fr: { faux: /Code incorrect ou expiré/, lien: /Lien expiré|colle le PLUS RÉCENT/, renvoyer: /Renvoyer le code/ },
  en: { faux: /Wrong or expired code/, lien: /Link expired|paste the MOST RECENT/, renvoyer: /Resend code/ },
};

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Une mutation réécrit le JavaScript ou la feuille servis : le banc doit la voir.
const muter = (txt) => {
  // (minifié : « …length>1)&&U(n)} » — l'appel qui envoie au 6e chiffre)
  if (MUTATION === 'pas-auto') return txt.replace(/(\.length>1\))&&[A-Za-z_$][\w$]*\(([A-Za-z_$][\w$]*)\)\}/g, '$1&&void $2}');
  if (MUTATION === 'rouge') return txt.split('.vrm-code-message{').join('.vrm-code-message{color:#E5484D!important;');
  if (MUTATION === 'tnum') return txt.split('"kern" 1,"cv11" 1!important').join('"tnum" 1,"kern" 1!important');
  if (MUTATION === 'lien') return txt.replace(/"cx\.lien\.codeFaux":"[^"]*"/g, '"cx.lien.codeFaux":"Lien expiré ou déjà utilisé."');
  return txt;
};
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  const ext = path.extname(p);
  r.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
  if (MUTATION && (ext === '.js' || ext === '.css')) return r.end(muter(fs.readFileSync(p, 'utf8')));
  r.end(fs.readFileSync(p));
});

async function brancher(pg, etat) {
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await pg.route('**/auth/v1/**', async (route) => {
    const u = new URL(route.request().url());
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: {} });
    if (/\/resend$/.test(u.pathname)) { etat.resend++; return j(200, {}); }
    if (/\/verify$/.test(u.pathname)) {
      let corps = {}; try { corps = JSON.parse(route.request().postData() || '{}'); } catch (_) {}
      etat.verify.push(corps.token || corps.token_hash || '');
      if (etat.tenir) await etat.tenir;   // §6.5 : un geste « pendant » se juge sur une requête TENUE
      if (etat.verdict !== 'ok') return j(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      return j(200, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: UID, email: EMAIL, email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(), factors: [] } });
    }
    // (18 déc.) La vraie forme : un compte pas encore confirmé n'a PAS de session par mot de passe (l'étape du code la
    // retente en silence au retour sur l'app, src/ecrans/Connexion.jsx) ; avant, ce faux GoTrue en donnait une.
    if (/\/token$/.test(u.pathname) && u.searchParams.get('grant_type') === 'password') return j(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
    if (/\/factors|\/user$/.test(u.pathname)) return j(200, { id: UID, email: EMAIL, factors: [] });
    return j(200, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: { id: UID, email: EMAIL } });
  });
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' }));
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=confidentialite/.test(u)) return json({ ok: true, uid: UID });
    if (/mode=abonnement/.test(u)) return json({ ok: true, configure: false, obligatoire: false, proprietaire: false, acces: true, essaiDispo: false });
    return json({});
  });
}
// (16 déc.) Le trait d'union se mesure : chaque « - » d'un mot (e-mail, E-Mail) aussi large qu'un trait d'union du même
// texte SANS chiffres tabulaires (le « tnum » global d'Inter l'élargissait : « e - mail »). Rend les écarts (px).
const TRAITS = (racine) => {
  const ecarts = [];
  const w = document.createTreeWalker(document.querySelector(racine) || document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue; const el = n.parentElement; if (!el || !el.getClientRects().length) continue;
    for (let i = t.indexOf('-'); i > 0; i = t.indexOf('-', i + 1)) {
      if (!/\p{L}/u.test(t[i - 1] || '') || !/\p{L}/u.test(t[i + 1] || '')) continue;
      let d = i; while (d > 0 && /[\p{L}]/u.test(t[d - 1])) d--;
      let f = i + 1; while (f < t.length && /[\p{L}-]/u.test(t[f])) f++;
      const r = document.createRange(); r.setStart(n, d); r.setEnd(n, f);
      if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) continue;   // coupé en fin de ligne (« one-» / « click ») : sa largeur est celle du paragraphe
      const lu = r.getBoundingClientRect().width;
      // la sonde vit DANS l'élément (même police, graisse, taille, espacement), sans aucun réglage de chiffres
      const s = document.createElement('span');
      s.textContent = t.slice(d, f); s.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-feature-settings:"kern" 1,"cv11" 1 !important;font-variant-numeric:normal !important';
      el.appendChild(s); const ref = s.getBoundingClientRect().width; s.remove();
      ecarts.push({ mot: t.slice(d, f), ecart: +(lu - ref).toFixed(1) });
    }
  }
  return ecarts;
};
async function inscrire(pg, cliche) {
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-cta="inscription"]', { timeout: 30000 });
  await pg.click('[data-cta="inscription"]');
  await pg.waitForSelector('#vrm-cx-password', { timeout: 30000 });
  await pg.waitForTimeout(900); // l'entrée en fondu de la carte
  if (cliche) await cliche('00-inscription');
  inscrire.traits = await pg.evaluate(TRAITS, '.vrm-cx');
  inscrire.regles = await pg.evaluate(() => [...document.querySelectorAll('#vrm-cx-regles li')].map((l) => l.innerText.trim()));
  const prenom = await pg.$('#vrm-cx-prenom, input[autocomplete="given-name"]'); if (prenom) await prenom.fill('Léa');
  await pg.fill('input[type="email"]', EMAIL);
  await pg.fill('#vrm-cx-password', 'Sneakers2026');
  await pg.click('[data-auth-valider]');
  await pg.waitForSelector('[data-code-email] [data-code-champ]', { timeout: 15000 }).catch(() => {});
  await pause(700);
}

async function scenario(nav, { largeur, langue, sombre }) {
  const tel = largeur < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: largeur, height: 950 } }), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.addInitScript(({ lg, sombre }) => { try { localStorage.setItem('vrm_langue', lg); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); } catch (_) {} }, { lg: langue, sombre });
  const etat = { verify: [], resend: 0, verdict: 'faux', tenir: null };
  await brancher(pg, etat);
  const v = `${largeur}-${sombre ? 'sombre' : 'clair'}-${langue}`;
  if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
  const cliche = (nom) => pg.screenshot({ path: path.join(SORTIE, `${v}-${nom}.png`) }).catch(() => {});
  await inscrire(pg, cliche);

  // A. l'étape à part.
  const forme = await pg.evaluate(() => {
    const vis = (e) => { if (!e) return false; const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const champ = document.querySelector('[data-code-champ]');
    const pleins = [...document.querySelectorAll('button')].filter(vis).filter((b) => { const m = (getComputedStyle(b).backgroundColor.match(/[\d.]+/g) || []); return m.length && (m.length < 4 || Number(m[3]) > 0.5) && b.getBoundingClientRect().width > 120; });
    return { etape: !!document.querySelector('[data-code-email]'), cases: document.querySelectorAll('[data-code-case]').length,
      seConnecter: vis(document.querySelector('[data-auth-valider]')), pleins: pleins.map((b) => b.innerText.trim()),
      otp: champ && champ.getAttribute('autocomplete'), mode: champ && champ.getAttribute('inputmode'), adresse: (document.querySelector('[data-code-adresse]') || {}).innerText || '' };
  });
  dit(forme.etape && forme.cases === N && forme.adresse === EMAIL, `${v} A : une étape à part, ${N} cases, l'adresse en gras`, JSON.stringify(forme));
  dit(!forme.seConnecter && !forme.pleins.length, `${v} A : ni « Se connecter » ni bouton plein`, JSON.stringify(forme.pleins));
  const traits = [...(inscrire.traits || []), ...(await pg.evaluate(TRAITS, '[data-code-email]'))];
  // Un ESPACE élargit : un écart négatif (crénage plus serré du texte réel, −1,2 px) n'en est pas un.
  const larges = traits.filter((x) => x.ecart > 1);
  dit(traits.length > 0 && !larges.length || (langue === 'en' && !larges.length), `${v} A : « e-mail » sans espace autour du trait d'union (inscription et code)`, JSON.stringify(larges.length ? larges : traits.slice(0, 3)));
  // (16 déc.) L'indice de longueur vient de LA règle (src/auth/regleMotDePasse.js, MDP_MIN) dès qu'elle existe : aucun chiffre écrit en dur.
  { const f = path.join(__dirname, '..', '..', 'src', 'auth', 'regleMotDePasse.js');
    const min = fs.existsSync(f) ? Number((fs.readFileSync(f, 'utf8').match(/export const MDP_MIN = (\d+)/) || [])[1]) : null;
    if (min) dit((inscrire.regles || []).some((t) => new RegExp('\\b' + min + '\\b').test(t)) && !(inscrire.regles || []).some((t) => /\b8\b/.test(t) && min !== 8), `${v} A : l'indice du mot de passe dit ${min} (la règle)`, JSON.stringify(inscrire.regles)); }
  dit(forme.otp === 'one-time-code' && forme.mode === 'numeric', `${v} A : le champ propose le code de Mail (one-time-code, numérique)`, JSON.stringify(forme));
  if (!forme.etape) { await cliche('ko'); await ctx.close(); return; }
  await cliche('01-code-vide');
  if (tel) {
    // Le clavier ouvert (≈ 336 px sur un iPhone de 844) : les cases et « Rien reçu ? » restent visibles au-dessus.
    await pg.setViewportSize({ width: 390, height: 508 }); await pause(400);
    const bas = await pg.evaluate(() => { const e = document.querySelector('[data-code-renvoi]') || document.querySelector('[data-code-cases]'); return e ? Math.round(e.getBoundingClientRect().bottom) : null; });
    await cliche('01b-clavier-ouvert');
    dit(bas != null && bas <= 508, `${v} A : clavier ouvert, les cases et « Rien reçu ? » restent au-dessus`, String(bas));
    await pg.setViewportSize({ width: 390, height: 844 }); await pause(300);
  }

  // B. le décompte, dès l'arrivée.
  const att = await pg.evaluate(() => { const e = document.querySelector('[data-code-attente]'); return e ? { n: Number(e.getAttribute('data-code-attente')), t: e.innerText } : null; });
  dit(att && att.n >= 50 && att.n <= 60 && /0:5\d|1:00/.test(att.t), `${v} B : « Renvoyer dans 0:5x » dès l'arrivée`, JSON.stringify(att));

  // C. cinq chiffres n'envoient rien ; le 6e envoie seul, la roue PENDANT.
  await pg.locator('[data-code-champ]').focus();
  await pg.keyboard.type(DEBUT, { delay: 30 });
  await pause(500);
  dit(etat.verify.length === 0, `${v} C : ${N - 1} chiffres n'envoient rien`, `${etat.verify.length} envoi(s)`);
  await cliche('02-cinq-chiffres');
  let lacher; etat.tenir = new Promise((r) => { lacher = r; });
  await pg.keyboard.type('9');
  await pause(500);
  const roue = await pg.locator('[data-code-roue]').count();
  await cliche('03-roue');
  dit(etat.verify.length === 1 && etat.verify[0] === FAUX, `${v} C : le ${N}e chiffre envoie seul le code`, JSON.stringify(etat.verify));
  dit(roue === 1, `${v} C : la roue se voit pendant la vérification`);
  lacher(); etat.tenir = null;
  await pause(900);

  // D. le code refusé.
  const refus = await pg.evaluate(() => {
    const m = document.querySelector('[data-code-message]');
    const cases = [...document.querySelectorAll('[data-code-case]')];
    const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const rouge = (c) => { const [r, g, b] = rgb(c); return r > 150 && r > g * 1.6 && r > b * 1.6; };
    const boite = document.querySelector('[data-code-cases]');
    return { message: m ? m.innerText : '', erreur: boite ? boite.getAttribute('data-erreur') : null,
      code: cases.map((c) => c.innerText).join(''), rouge: [m, ...cases].filter(Boolean).some((e) => rouge(getComputedStyle(e).color) || rouge(getComputedStyle(e).borderTopColor)) };
  });
  await pause(500);
  await cliche('04-refuse');
  dit(TEXTES[langue].faux.test(refus.message) && !TEXTES[langue].lien.test(refus.message), `${v} D : « code incorrect ou expiré », jamais « lien expiré »`, refus.message);
  dit(refus.erreur === '1' && refus.code === FAUX, `${v} D : les cases encadrées gardent le code refusé`, JSON.stringify(refus));
  dit(!refus.rouge, `${v} D : aucune couleur rouge (le rouge est au doublon de N°)`, JSON.stringify(refus));
  await pg.keyboard.type('4');
  await pause(300);
  const reprise = await pg.evaluate(() => ({ code: [...document.querySelectorAll('[data-code-case]')].map((c) => c.innerText).join(''), message: !!document.querySelector('[data-code-message]') }));
  dit(reprise.code === '4' && !reprise.message, `${v} D : la frappe suivante repart de la case 1, la phrase part`, JSON.stringify(reprise));
  await pg.keyboard.type('8');
  await pg.keyboard.press('Backspace');
  await pause(200);
  const recul = await pg.evaluate(() => [...document.querySelectorAll('[data-code-case]')].map((c) => c.innerText).join(''));
  dit(recul === '4', `${v} E : l'effacement recule d'une case`, recul);
  await pg.keyboard.press('Backspace');

  // E. le collage, puis F. le code juste.
  etat.verdict = 'ok';
  let lacher2; etat.tenir = new Promise((r) => { lacher2 = r; });
  await pg.evaluate(() => {
    const champ = document.querySelector('[data-code-champ]');
    const dt = new DataTransfer(); dt.setData('text/plain', 'Code : 482 917');
    champ.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await pause(150);
  await cliche('05-colle');
  const colle = await pg.evaluate(() => [...document.querySelectorAll('[data-code-case]')].map((c) => c.innerText).join(''));
  dit(colle === '482917' && etat.verify[etat.verify.length - 1] === '482917', `${v} E : un collage de 6 chiffres (l'ancien réglage de Supabase) remplit les cases et envoie`, JSON.stringify({ colle, verify: etat.verify }));
  lacher2(); etat.tenir = null;
  await pause(2500);
  dit(!(await pg.locator('[data-code-email]').count()), `${v} F : le code juste ouvre l'app`);
  dit(!erreurs.length, `${v} F : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}

// V (20 déc., codes-anti-robot) : 5 codes faux de suite ⇒ le champ se verrouille, le compte à rebours se lit, et plus
// AUCUNE vérification ne part tant qu'il est verrouillé (requêtes comptées à la vraie route /verify).
async function verrou(nav, { largeur, sombre }) {
  const tel = largeur < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: largeur, height: 950 } }), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('vinted_dark', JSON.stringify(!!s)); localStorage.setItem('vrm_apparence', s ? 'sombre' : 'clair'); } catch (_) {} }, sombre);
  const etat = { verify: [], resend: 0, verdict: 'faux', tenir: null };
  await brancher(pg, etat);
  const v = `${largeur}-${sombre ? 'sombre' : 'clair'}-fr`;
  fs.mkdirSync(SORTIE, { recursive: true });
  await inscrire(pg, null);
  await pg.locator('[data-code-champ]').focus();
  for (let i = 0; i < 5; i++) { await pg.keyboard.type(String(i + 1).repeat(N), { delay: 15 }); await pause(700); }
  const lu = await pg.evaluate(() => { const m = document.querySelector('[data-code-verrou]'); const b = document.querySelector('[data-code-cases]');
    return { verrou: b && b.getAttribute('data-verrou'), reste: m ? Number(m.getAttribute('data-code-verrou')) : null, texte: m ? m.innerText : '', lecture: !!(document.querySelector('[data-code-champ]') || {}).readOnly }; });
  await pg.screenshot({ path: path.join(SORTIE, `${v}-06-verrou.png`) }).catch(() => {});
  dit(etat.verify.length === 5, `${v} V : cinq codes faux partent (un par code)`, JSON.stringify(etat.verify));
  dit(lu.verrou === '1' && lu.lecture && lu.reste > 0 && /Trop d.essais/.test(lu.texte) && /\d:\d\d/.test(lu.texte), `${v} V : au 5e, le champ se verrouille et dit le temps et le geste`, JSON.stringify(lu));
  await pg.keyboard.type('7'.repeat(N), { delay: 15 }); await pause(700);
  await pg.keyboard.press('Enter'); await pause(300);
  dit(etat.verify.length === 5, `${v} V : verrouillé, plus aucune vérification ne part`, `${etat.verify.length} envoi(s)`);
  await ctx.close();
}

// K (31 déc., Julien : l'e-mail d'inscription portait 6 chiffres, l'écran 8 cases, rien ne partait — Supabase envoie encore 6) :
//   K1 six chiffres TAPÉS puis rien : après la pause (1,2 s), UNE vérification part, avec ces six chiffres ;
//   K2 six chiffres arrivés D'UN COUP (le remplissage de l'iPhone, « one-time-code ») : la vérification part aussitôt ;
//   K3 un code à 8 tapé à vitesse normale : rien ne part avant le 8e chiffre, puis UNE fois les 8.
async function courts(nav, { largeur }) {
  const tel = largeur < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: largeur, height: 950 } }), colorScheme: 'dark' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_langue', 'fr'); } catch (_) {} });
  const etat = { verify: [], resend: 0, verdict: 'faux', tenir: null };
  await brancher(pg, etat);
  await inscrire(pg, null);
  const v = `${largeur}-court`;
  // L'écran du code DOIT être là avant de taper (sous charge, `inscrire` peut rendre la main avant lui : la frappe partirait dans le vide).
  await pg.waitForSelector('[data-code-email] [data-code-champ]', { state: 'visible', timeout: 45000 });
  await pause(400);
  const vider = async () => { await pg.locator('[data-code-champ]').focus(); for (let i = 0; i < 12; i++) await pg.keyboard.press('Backspace'); await pause(200); };
  // K1
  await pg.locator('[data-code-champ]').focus();
  await pg.keyboard.type('135792', { delay: 90 });
  await pause(500);
  const avantPause = etat.verify.length;
  await pause(1300);
  dit(avantPause === 0 && etat.verify.length === 1 && etat.verify[0] === '135792', `${v} K1 : six chiffres tapés, la pause passée ⇒ UNE vérification, ces six chiffres`, JSON.stringify({ avantPause, verify: etat.verify }));
  await pause(800);
  // K2 (le champ, après un refus, repart de la case 1 à la frappe suivante : on le vide d'abord)
  await vider(); const n2 = etat.verify.length;
  await pg.evaluate(() => {
    const c = document.querySelector('[data-code-champ]');
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(c, '482917');
    c.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText', data: '482917' }));
  });
  await pause(400);
  dit(etat.verify.length === n2 + 1 && etat.verify[n2] === '482917', `${v} K2 : six chiffres d'un coup (remplissage) ⇒ la vérification part aussitôt`, JSON.stringify(etat.verify.slice(n2)));
  await pause(1500);
  dit(etat.verify.length === n2 + 1, `${v} K2 : une seule fois (la pause ne la renvoie pas)`, JSON.stringify(etat.verify.slice(n2)));
  // K3
  await vider(); const n3 = etat.verify.length;
  await pg.keyboard.type('2468013', { delay: 180 });
  await pause(150);
  const avant8 = etat.verify.length - n3;
  await pg.keyboard.type('5');
  await pause(600);
  dit(avant8 === 0 && etat.verify.length === n3 + 1 && etat.verify[n3] === '24680135', `${v} K3 : un code à 8 tapé : rien avant le 8e chiffre, puis UNE fois les 8`, JSON.stringify({ avant8, verify: etat.verify.slice(n3) }));
  await ctx.close();
}

// B (suite) : le décompte suit le temps, se termine, « Renvoyer le code » part (horloge de la page avancée).
async function decompte(nav, { langue }) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  await pg.addInitScript((lg) => { try { localStorage.setItem('vrm_langue', lg); } catch (_) {} }, langue);
  const etat = { verify: [], resend: 0, verdict: 'faux', tenir: null };
  await brancher(pg, etat);
  await pg.clock.install();
  await inscrire(pg, null);
  await pg.clock.fastForward(30000); await pause(600);
  const mi = await pg.evaluate(() => { const e = document.querySelector('[data-code-attente]'); return e ? Number(e.getAttribute('data-code-attente')) : null; });
  dit(mi != null && mi >= 25 && mi <= 31, `390-${langue} B : le décompte suit le temps`, String(mi));
  await pg.clock.fastForward(31000); await pause(600);
  const pret = await pg.locator('[data-code-renvoyer]').count();
  const libelle = pret ? await pg.locator('[data-code-renvoyer]').innerText() : '';
  dit(pret === 1 && TEXTES[langue].renvoyer.test(libelle), `390-${langue} B : au bout, « Renvoyer le code » se touche`, libelle);
  if (pret) { await pg.click('[data-code-renvoyer]'); await pause(600); }
  const relance = await pg.evaluate(() => { const e = document.querySelector('[data-code-attente]'); return e ? Number(e.getAttribute('data-code-attente')) : null; });
  dit(etat.resend === 1 && relance != null && relance >= 55, `390-${langue} B : le code part, le décompte repart`, JSON.stringify({ resend: etat.resend, relance }));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance d’abord `npm run build`.'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const vues = (process.env.VUES || '390-sombre-fr,390-clair-fr,1512-sombre-fr,1512-clair-en,390-sombre-en').split(',').filter(Boolean);
    for (const vue of vues) {
      const [l, t, lg] = vue.split('-');
      try { await scenario(nav, { largeur: Number(l), sombre: t === 'sombre', langue: lg }); } catch (e) { dit(false, vue, e.message.slice(0, 200)); }
    }
    const verrous = process.env.VERROU == null ? ['390-sombre', '1512-clair'] : process.env.VERROU.split(',').filter(Boolean);
    for (const vue of verrous) { const [l, t] = vue.split('-'); try { await verrou(nav, { largeur: Number(l), sombre: t === 'sombre' }); } catch (e) { dit(false, `verrou ${vue}`, e.message.slice(0, 200)); } }
    const crt = process.env.COURTS == null ? ['390', '1512'] : process.env.COURTS.split(',').filter(Boolean);
    for (const l of crt) { try { await courts(nav, { largeur: Number(l) }); } catch (e) { dit(false, `courts ${l}`, e.message.slice(0, 200)); } }
    const dec = process.env.DECOMPTE == null ? ['fr', 'en'] : process.env.DECOMPTE.split(',').filter(Boolean);
    for (const lg of dec) { try { await decompte(nav, { langue: lg }); } catch (e) { dit(false, `décompte ${lg}`, e.message.slice(0, 200)); } }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
