require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « QUE MON POTE PUISSE COMPRENDRE ABSOLUMENT TOUT » (24 déc. 2026) — RENDU, faux serveur, tout inventé ici
//    K  la page du créateur (`?espace-partenaire=`) : le kit (QR dessiné dans la page et RELU par jsQR = SON lien, PNG
//       téléchargé, trois textes avec lien + code + mention, « Copier » = le texte) ; aucune requête hors de localhost ;
//    V  la visite : ouverte seule la 1re fois, 5 étapes, chaque cible À L'ÉCRAN quand sa bulle est montrée, « Passer »
//       la range, rechargée ⇒ plus de visite, « Revoir la visite » la relance ;
//    P  « J'ai un code » au paiement (Réglages → Abonnement, carte Tout VRM) : verdict du serveur pendant la frappe
//       (créateur, parrain, inconnu) ; « S'abonner » ⇒ code créateur ⇒ POST mode=partenaire rattacher, PAS de Stripe,
//       prix relu, « Code appliqué » ; toucher suivant ⇒ mode=checkout ; parrain ⇒ mode=parrainage ; inconnu ou refusé
//       (« ancien ») ⇒ rien d'écrit, pas de Stripe, la phrase dit le geste.
//  390 px tactile et 1512 px, clair et sombre ; rien ne déborde ; aucune erreur de page. Captures : $BANC_CAPTURES.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
let jsQR = require(path.join(RACINE, 'node_modules', 'jsqr')); jsQR = jsQR.default || jsQR;
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 24391;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-createur-kit');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION_BANC = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.test' } };
const JETON = 'Ab3dEf6hIj9kLm2nOp5qRs8tUv1wXy4zAb7cDe0fGh2';
const LIEN = 'https://vrm.center/p/LEO';
const J = 864e5, NOW = Date.now(), iso = (ms) => new Date(ms).toISOString();
// La page du créateur, à la forme de `vuePartenaire` (api/_lib/partenaires.js) — des nombres inventés.
const tete = { clics: 42, essais: 3, essaisPayants: 1, payants: 1, resilies: 0, moisCentimes: 400, totalCentimes: 400, duCentimes: 0, aVenirCentimes: 400, verseCentimes: 0, seuilCentimes: 5000,
  acces: { etat: 'ouvert', echeance: iso(NOW + 10 * J), clients: 0, clientsMin: 1, joursRestants: 10 } };
const PAGE = { ok: true, nom: 'Leo', code: 'LEO', lien: LIEN, pause: false, type: 'createur', tauxPourcent: 20, ferme: false, commissionCentimes: null, delaiJours: 30, au: iso(NOW),
  chiffres: { totalCentimes: 400, duCentimes: 0, verseCentimes: 0 }, suivi: { tete, courbe: [], abonnes: [{ rang: 1, depuis: iso(NOW - 5 * J), plan: 'pro', etat: 'payant', cumulCentimes: 400, commissions: [] }] },
  acces: { ...tete.acces, ouvertParLui: false, conditions: null }, conditionsVersion: '2026-12-23', versement: { auto: false, seuilCentimes: 5000, compte: 'aucun' } };
const OFFRES = { extension: { ouvert: true, texte: '9,99 € / mois' }, pro: { ouvert: true, texte: '19,99 € / mois' }, illimite: { ouvert: false, bientot: true } };
const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: 19.99, devise: 'eur', intervalle: 'month' }, prixConforme: true, statut: null, actif: false, peutGerer: false, essaiDispo: false, finPeriode: null, plan: 'gratuit', offres: OFFRES };

let ko = 0, ok = 0;
const captures = [];
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 220)); } };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const capture = async (pg, nom, plein = true) => {
  const f = path.join(CAPTURES, nom + '.png');
  await pg.screenshot({ path: f, fullPage: plein }).catch(() => {});
  captures.push(f);
};
const attendre = (pg, sel, ms = 15000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function contexte(nav, largeur, sombre) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', acceptDownloads: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  return ctx;
}

// ── K + V : la page du créateur ───────────────────────────────────────────────────────────────────────────────────────
async function pageCreateur(nav, largeur, sombre) {
  const s = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  const ctx = await contexte(nav, largeur, sombre);
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  const dehors = [];
  await pg.addInitScript((sombre) => { try { localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { dehors.push(r.request().url()); return r.abort(); });
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url();
    const json = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=partenaire&j=/.test(u)) return json(PAGE);
    if (/mode=affiliation&quoi=iban-createur/.test(u)) return json({ ok: true, iban: { masque: 'FR76 •••• 1234' } });
    return json({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?espace-partenaire=${JETON}`, { waitUntil: 'domcontentloaded' });
  const lu = await attendre(pg, '[data-kit-createur]', 20000);
  dit(lu, `K0 (${s}) la page du créateur montre son kit`);
  // V : la visite s'ouvre seule.
  const visite = await attendre(pg, '[data-visite-ecran="createur"]', 6000);
  const total = visite ? await pg.getAttribute('[data-visite-rang]', 'data-visite-total').catch(() => null) : null;
  dit(visite && total === '5', `V1 (${s}) la visite s'ouvre seule la 1re fois, 5 étapes`, `total=${total}`);
  if (visite) {
    const vus = [];
    for (let k = 0; k < 6; k++) {
      await pg.waitForTimeout(350);
      const e = await pg.evaluate(() => {
        const v = document.querySelector('[data-visite-ecran="createur"]'); if (!v) return null;
        const el = document.querySelector(v.getAttribute('data-visite-cible')); const b = v.querySelector('.vrm-visite-bulle');
        const r = el && el.getBoundingClientRect(), rb = b && b.getBoundingClientRect();
        return { cle: v.getAttribute('data-visite'), aLEcran: !!(r && r.top >= -2 && r.bottom <= innerHeight + 2), bulle: !!(rb && rb.top >= 0 && rb.bottom <= innerHeight + 1 && rb.left >= 0 && rb.right <= innerWidth + 1), texte: (v.querySelector('[data-visite-texte]') || {}).textContent || '' };
      });
      if (!e) break;
      vus.push(e);
      if (k === 0) await capture(pg, `visite-${e.cle}-${s}`, false);
      if (e.cle === 'argent') await capture(pg, `visite-${e.cle}-${s}`, false);
      const fin = await pg.$('[data-visite-suivant]');
      if (!fin) break;
      if (e.cle === 'iban') break;
      await fin.click();
    }
    const cles = vus.map((v) => v.cle).join(',');
    dit(cles === 'lien,kit,chiffres,argent,iban', `V2 (${s}) les 5 étapes dans l'ordre`, cles);
    dit(vus.length && vus.every((v) => v.aLEcran && v.bulle), `V3 (${s}) chaque cible ET sa bulle sont à l'écran quand l'étape est montrée`, JSON.stringify(vus.filter((v) => !v.aLEcran || !v.bulle)));
    dit(vus.every((v) => v.texte && !/affl\.visite/.test(v.texte)), `V4 (${s}) chaque bulle a sa phrase (aucune clé brute)`, vus.map((v) => v.texte).join(' | '));
    const boutons = await pg.evaluate(() => [...document.querySelectorAll('.vrm-visite-bulle button')].map((b) => b.textContent));
    dit(!boutons.some((t) => /^visite\./.test(t)), `V5 (${s}) les boutons de la bulle sont traduits`, boutons.join('|'));
    await pg.click('[data-visite-passer]');
    await pg.waitForTimeout(300);
    dit(!(await pg.$('[data-visite-ecran="createur"]')), `V6 (${s}) « Passer » range la visite`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await attendre(pg, '[data-kit-createur]', 20000);
    await pg.waitForTimeout(1500);
    dit(!(await pg.$('[data-visite-ecran="createur"]')), `V7 (${s}) rechargée : la visite ne revient pas toute seule`);
    await pg.click('[data-visite-createur-revoir]');
    dit(await attendre(pg, '[data-visite-ecran="createur"]', 4000), `V8 (${s}) « Revoir la visite » la relance`);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    dit(!(await pg.$('[data-visite-ecran="createur"]')), `V9 (${s}) Échap la ferme`);
  }
  // K : le QR relu = SON lien.
  const px = await pg.evaluate(async () => {
    const svg = document.querySelector('[data-kit-qr]'); if (!svg) return null;
    const x = new XMLSerializer().serializeToString(svg);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x);
    await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 400, 400);
    return Array.from(g.getImageData(0, 0, 400, 400).data);
  });
  const qr = px ? jsQR(Uint8ClampedArray.from(px), 400, 400) : null;
  dit(qr && qr.data === LIEN, `K1 (${s}) le QR dessiné dans la page se lit : ${LIEN}`, qr ? qr.data : 'illisible');
  // Les trois textes.
  const textes = await pg.$$eval('[data-kit-texte]', (l) => l.map((e) => ({ s: e.getAttribute('data-kit-texte'), t: e.querySelector('[data-kit-texte-corps]').textContent })));
  dit(textes.length === 3 && textes.every((x) => x.t.includes(LIEN) && /\bLEO\b/.test(x.t) && /Collaboration commerciale|lien partenaire/.test(x.t)), `K2 (${s}) trois textes : le lien, le code et la mention`, JSON.stringify(textes));
  await pg.click('[data-kit-copier="post"]');
  await pg.waitForTimeout(250);
  const presse = await pg.evaluate(() => navigator.clipboard.readText().catch(() => null));
  const post = (textes.find((x) => x.s === 'post') || {}).t;
  dit(presse && presse === post, `K3 (${s}) « Copier » met CE texte dans le presse-papiers`, presse);
  // Le PNG.
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }).catch(() => null), pg.click('[data-kit-qr-telecharger]')]);
  let png = null;
  if (dl) { const f = path.join(CAPTURES, `qr-${s}.png`); await dl.saveAs(f).catch(() => {}); try { png = fs.readFileSync(f); } catch (_) {} }
  dit(dl && dl.suggestedFilename() === 'VRM-QR-LEO.png' && png && png.slice(1, 4).toString() === 'PNG' && png.length > 2000, `K4 (${s}) « Télécharger le QR » ⇒ VRM-QR-LEO.png, dessiné dans la page`, dl ? dl.suggestedFilename() + ' ' + (png ? png.length : 0) : 'aucun téléchargement');
  dit(!dehors.length, `K5 (${s}) aucune requête hors de VRM (QR sans service externe)`, dehors.join(', '));
  const d = await deborde(pg);
  dit(d <= 1, `K6 (${s}) rien ne déborde`, String(d));
  const brut = await pg.evaluate(() => (document.body.innerText.match(/\b(affl|paiement|visite)\.[a-z.]+/g) || []).join(','));
  dit(!brut, `K7 (${s}) aucune clé de traduction brute`, brut);
  await pg.$eval('[data-kit-createur]', (e) => e.scrollIntoView({ block: 'start' }));
  await capture(pg, `kit-${s}`, false);
  await capture(pg, `page-${s}`, true);
  dit(!erreurs.length, `K8 (${s}) aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}

// ── P : « J'ai un code » au paiement ──────────────────────────────────────────────────────────────────────────────────
async function paiement(nav, largeur, sombre, cas) {
  const s = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  const ctx = await contexte(nav, largeur, sombre);
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre }) => {
    try {
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
      localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now()));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
      const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t }));
      localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: {} }));
    } catch (_) {}
  }, { s: SESSION_BANC, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => {
    const u = r.request().url();
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true }, disable_signup: false }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION_BANC.user }) });
  });
  await pg.route('**/rest/v1/**', (r) => {
    const m = r.request().method();
    if (m !== 'GET' && !/\/rpc\//.test(r.request().url())) return r.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  const appels = [];
  let lecturesAbo = 0;
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url(), m = r.request().method(), corps = r.request().postData() || '';
    const json = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=abonnement/.test(u)) { lecturesAbo++; return json(ABO); }
    if (/mode=factures/.test(u)) return json({ ok: true, carte: null, factures: [] });
    if (/mode=affiliation&quoi=code/.test(u)) {
      appels.push({ m, u });
      const c = decodeURIComponent((/[?&]c=([^&]*)/.exec(u) || [])[1] || '');
      if (c === 'LEO') return json({ ok: true, sorte: 'partenaire', code: 'LEO', lien: 'LEO', nom: 'Leo' });
      if (c === 'K7QM2RTA') return json({ ok: true, sorte: 'parrain', code: 'K7QM2RTA', lien: 'K7QM2RTA', nom: null });
      if (c === 'VIEUX') return json({ ok: true, sorte: 'partenaire', code: 'VIEUX', lien: 'VIEUX', nom: 'Vieux' });
      return json({ ok: true, inconnu: true });
    }
    if (/mode=partenaire|mode=parrainage|mode=checkout/.test(u) && m === 'POST') {
      appels.push({ m, u, corps });
      if (/mode=checkout/.test(u)) return json({ ok: false, message: 'banc : Stripe pas ouvert' }, 400);
      let b = {}; try { b = JSON.parse(corps); } catch (_) {}
      if (b.code === 'VIEUX') return json({ ok: false, raison: 'ancien', message: 'Le parrainage est réservé aux comptes VRM créés depuis moins de 30 jours.' }, 409);
      return json({ ok: true });
    }
    if (/mode=parrainage/.test(u)) return json({ ok: true, installe: true, ouvert: true, code: 'ABCDEFGH', suivi: { inscrits: 0, payes: 0, moisOfferts: 0, enAttente: 0 }, filleuls: [], filleul: null, gains: null });
    return json({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=settings&vue=abonnement`, { waitUntil: 'domcontentloaded' });
  const carte = '[data-offre="pro"]';
  const vu = await attendre(pg, `${carte} [data-code-createur-paiement-ouvrir]`, 20000);
  dit(vu, `P0 (${s}) « J’ai un code » est sur la carte Tout VRM, au paiement`);
  if (!vu) { await capture(pg, `paiement-echec-${s}`, false); await ctx.close(); return; }
  const libelle = await pg.textContent(`${carte} [data-code-createur-paiement-ouvrir]`);
  dit(/J’ai un code$/.test((libelle || '').trim()), `P1 (${s}) le bouton dit « J’ai un code »`, libelle);
  await pg.click(`${carte} [data-code-createur-paiement-ouvrir]`);
  const champ = `${carte} [data-code-paiement-champ]`;
  await pg.fill(champ, cas.code.toLowerCase());
  await pg.waitForFunction((sel) => { const e = document.querySelector(sel); return e && !['', 'verif'].includes(e.getAttribute('data-code-paiement-etat')); }, `${carte} [data-code-createur-paiement]`, { timeout: 6000 }).catch(() => {});
  const etat = await pg.getAttribute(`${carte} [data-code-createur-paiement]`, 'data-code-paiement-etat');
  const phrase = (await pg.textContent(`${carte} [data-code-paiement-phrase]`).catch(() => '')) || '';
  const valeur = await pg.inputValue(champ);
  dit(valeur === cas.code && etat === cas.etat && cas.phrase.test(phrase), `P2 ${cas.nom} (${s}) tapé en minuscules ⇒ ${cas.code}, le serveur dit : « ${phrase} »`, `etat=${etat} valeur=${valeur}`);
  if (cas.nom === 'créateur') await capture(pg, `paiement-code-${s}`, false);
  // Cocher les deux cases, puis « S'abonner ».
  for (const sel of ['[data-case-cgv] input', '[data-case-acces-immediat] input', '[data-case-risques] input']) await pg.check(`${carte} ${sel}`);
  const avant = appels.length, aboAvant = lecturesAbo;
  await pg.click(`${carte} [data-sabonner]`);
  await pg.waitForTimeout(1500);
  const apres = appels.slice(avant);
  const rattache = apres.filter((a) => a.m === 'POST' && /mode=(partenaire|parrainage)/.test(a.u));
  const checkout = apres.filter((a) => /mode=checkout/.test(a.u));
  const texte = (await pg.textContent('body')).replace(/\s+/g, ' ');
  if (cas.route) {
    const bon = rattache.length === 1 && rattache[0].u.includes(cas.route) && JSON.parse(rattache[0].corps).action === 'rattacher' && JSON.parse(rattache[0].corps).code === cas.code;
    if (cas.refus) {
      dit(bon && !checkout.length && cas.refus.test(texte), `P3 ${cas.nom} (${s}) refusé par le serveur ⇒ pas de Stripe, la phrase dit le geste`, JSON.stringify(apres.map((a) => a.u.replace(/^.*\?/, ''))));
    } else {
      const etat2 = await pg.getAttribute(`${carte} [data-code-createur-paiement]`, 'data-code-paiement-etat');
      dit(bon && !checkout.length && /Code appliqué/.test(texte) && lecturesAbo > aboAvant && etat2 === 'applique', `P3 ${cas.nom} (${s}) « S’abonner » ⇒ ${cas.route} rattacher, PAS de Stripe, prix relu, « Code appliqué »`, JSON.stringify({ u: apres.map((a) => a.u.replace(/^.*\?/, '')), lecturesAbo, aboAvant, etat2 }));
      if (cas.nom === 'créateur') await capture(pg, `paiement-applique-${s}`, false);
      const avant2 = appels.length;
      await pg.click(`${carte} [data-sabonner]`);
      await pg.waitForTimeout(1200);
      const apres2 = appels.slice(avant2);
      dit(apres2.some((a) => /mode=checkout/.test(a.u)) && !apres2.some((a) => /mode=(partenaire|parrainage)/.test(a.u)), `P4 ${cas.nom} (${s}) le toucher suivant ouvre le paiement (une seule présentation du code)`, JSON.stringify(apres2.map((a) => a.u.replace(/^.*\?/, ''))));
    }
  } else {
    dit(!rattache.length && !checkout.length && cas.refus.test(texte), `P3 ${cas.nom} (${s}) aucune écriture, pas de Stripe, la phrase dit le geste`, JSON.stringify(apres.map((a) => a.u.replace(/^.*\?/, ''))));
  }
  const d = await deborde(pg);
  dit(d <= 1, `P5 ${cas.nom} (${s}) rien ne déborde`, String(d));
  dit(!erreurs.length, `P6 ${cas.nom} (${s}) aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}

const CAS = [
  { nom: 'créateur', code: 'LEO', etat: 'ok', phrase: /Code de Leo reconnu/, route: 'mode=partenaire' },
  { nom: 'parrain', code: 'K7QM2RTA', etat: 'ok', phrase: /Code de parrainage reconnu/, route: 'mode=parrainage' },
  { nom: 'inconnu', code: 'ZZZZ', etat: 'inconnu', phrase: /n’existe pas/, route: null, refus: /Ce code n’existe pas\. Corrige-le ou efface-le pour payer sans\./ },
  { nom: 'refusé', code: 'VIEUX', etat: 'ok', phrase: /Code de Vieux reconnu/, route: 'mode=partenaire', refus: /moins de 30 jours\. Efface-le pour payer sans\./ },
];

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [l, sombre] of [[390, false], [390, true], [1512, false], [1512, true]]) {
      console.log(`\n▶ page du créateur ${l} ${sombre ? 'sombre' : 'clair'}`);
      await essaie(`page ${l} ${sombre}`, () => pageCreateur(nav, l, sombre));
    }
    for (const [l, sombre] of [[390, false], [1512, true]]) {
      console.log(`\n▶ « J’ai un code » au paiement ${l} ${sombre ? 'sombre' : 'clair'}`);
      for (const c of CAS) await essaie(`paiement ${c.nom} ${l}`, () => paiement(nav, l, sombre, c));
    }
  } finally { await nav.close(); srv.close(); }
  console.log('\nCaptures :\n' + captures.map((c) => '  ' + c).join('\n'));
  console.log(`\n${ko ? '❌' : '✅'} banc createur-kit : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
