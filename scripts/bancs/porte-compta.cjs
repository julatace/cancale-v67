require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════
//  BANC « PORTE COMPTA » (23 déc., train 6) — Julien : « c'est à partir de 19,99 la compta » ; « tu peux voir tes achats et
//  tes ventes, mais pas la somme… ça relève de la comptabilité » ; « ni les analyses ».
//  Avec les données inventées du mode exemple (des ventes, des achats, des montants réels de forme), un faux serveur rend
//  chaque offre ; sur Argent, Statistiques et Ma semaine, à 390 px tactile et 1512 px :
//    · Gratuit et 9,99 € : la carte « dès 19,99 € » (ProposerOffre raison « compta », offre visée 19,99 €) À LA PLACE de
//      l'écran ; l'écran n'est PAS monté ; AUCUN montant en euros dans la page hors du prix de la carte (pas un flou :
//      le texte n'existe pas) ; pas de carte d'aperçu par-dessus ;
//    · 19,99 €, l'ancien solo, le propriétaire : l'écran monté, des montants lus, aucune carte.
//  (23 déc., train 7, lot achats-sans-kops) La carte fermée peut aussi être l'écran « calculs fermés » (`data-calculs-ferme`,
//  src/abonnement/ChiffreFerme.jsx) : son bouton vise la même offre (19,99 €), ses cases sont le FAUX GABARIT constant
//  (`GABARIT` de calculsOffre.js, « 1 234,56 € ») — retiré du texte seulement s'il vaut EXACTEMENT une valeur du gabarit.
//  Une capture par plan, par écran, par largeur (BANC_CAPTURES). Aucune fixture : tout est inventé ici (le dépôt est public).
//  Prouvé rouge sur le code d'avant (porte absente) et par mutation (`porteCompta` toujours « ouvert »).
// ════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-porte-compta');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const J = 864e5;
const fin = (j) => new Date(Date.now() + j * J).toISOString();
const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, acces: true, lecture: true };
const PLANS = {
  gratuit: { ...base, acces: false, lecture: true, plan: 'gratuit', essaiDispo: true, finAncien: null },
  extension: { ...base, plan: 'extension', statut: 'active', finPeriode: fin(20), peutGerer: true, actif: true },
  pro: { ...base, plan: 'pro', statut: 'active', finPeriode: fin(20), peutGerer: true, actif: true },
  solo: { ...base, plan: 'solo', statut: 'active', finPeriode: fin(20), peutGerer: true, actif: true },
  proprietaire: { ...base, proprietaire: true, plan: 'illimite' },
};
const FERMES = new Set(['gratuit', 'extension']);
const ECRANS = (process.env.ECRANS || 'compta,dashboard,semaine').split(',');
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const SEULS = (process.env.PLANS || Object.keys(PLANS).join(',')).split(',');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
let EX = null;
async function exemple() {
  if (EX) return EX;
  const d = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleDonnees.js'));
  const b = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleBase.js'));
  const jeu = d.jeuExemple(Date.now());
  EX = { uid: d.UID_EXEMPLE, servir: b.servirTable, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  return EX;
}
async function ouvrir(nav, abo, tab, largeur) {
  const ex = await exemple();
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: ex.uid, email: 'vendeuse@exemple.test' } };
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); localStorage.setItem('vrm_aides_accueil', JSON.stringify({ v: 1, vues: { journee: t, compta: t, dashboard: t, semaine: t } })); } catch (_) {} }, { s: SESSION });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
    const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  // Attendre l'état RENDU (la carte, ou l'écran avec un montant), jamais un délai seul.
  await pg.waitForFunction(() => !!document.querySelector('[data-porte-compta="ferme"] [data-proposer-offre], [data-calculs-ferme] [data-calculs-ferme-offre]') || /\d[\d\s ]*(?:[,.]\d{1,2})?\s?€/.test((document.querySelector('.vrm-main') || document.body).innerText), null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  return { ctx, pg, erreurs };
}
const lire = (pg, tab) => pg.evaluate((tab) => {
  const porte = document.querySelector('[data-porte-compta]');
  const carte = document.querySelector('[data-porte-compta="ferme"] [data-proposer-offre]');
  const main = document.querySelector('.vrm-main') || document.body;
  const clone = main.cloneNode(true);
  clone.querySelectorAll('[data-proposer-offre]').forEach((e) => e.remove());
  // (23 déc., offres-v3) le bouton de l'écran fermé dit le PRIX DE L'OFFRE (lu de la règle), pas une somme du vendeur : retiré
  // seulement s'il porte ce prix et rien d'autre en euros.
  clone.querySelectorAll('[data-calculs-ferme-offre][data-calculs-ferme-prix]').forEach((e) => { const m = (e.textContent || '').match(/\d[\d\s  ]*(?:[,.]\d{1,2})?\s?€/g) || []; const c = Number(e.getAttribute('data-calculs-ferme-prix')); if (m.length <= 1 && (!m.length || Math.round(parseFloat(m[0].replace(/[\s  ]/g, '').replace(',', '.')) * 100) === c)) e.remove(); });
  // Le faux gabarit : retiré seulement s'il vaut une valeur CONSTANTE du gabarit (sinon il reste, et un vrai chiffre se voit).
  const GAB = ['1 234,56 €', '12', '34 %'];
  let gabaritFaux = 0;
  clone.querySelectorAll('[data-calcul-gabarit]').forEach((e) => { if (GAB.includes((e.textContent || '').trim())) e.remove(); else gabaritFaux++; });
  const ferme = document.querySelector('[data-calculs-ferme]');
  const btnFerme = ferme && ferme.querySelector('[data-calculs-ferme-offre]');
  // Tout le texte de la page (même caché, même flouté) : textContent, pas innerText.
  const montants = (clone.textContent || '').match(/\d[\d\s  ]*(?:[,.]\d{1,2})?\s?€|€\s?\d+/g) || [];
  return {
    porte: porte ? porte.getAttribute('data-porte-compta') : null,
    carte: carte ? { raison: carte.getAttribute('data-proposer-offre'), cible: carte.getAttribute('data-proposer-cible') }
      : (btnFerme ? { raison: 'compta', cible: btnFerme.getAttribute('data-calculs-ferme-offre'), forme: 'calculs-ferme' } : null),
    gabaritFaux,
    ecranMonte: !!document.querySelector(`[data-attente-ecran="${tab}"] [data-argent-nav], [data-attente-ecran="${tab}"] .n-v4-lab-section, [data-attente-ecran="${tab}"] [data-stats], [data-attente-ecran="${tab}"] [data-semaine]`),
    apercu: !!document.querySelector('[data-carte-apercu]'),
    montants: montants.slice(0, 4), nMontants: montants.length,
    deborde: document.documentElement.scrollWidth - window.innerWidth,
  };
}, tab);

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const plan of SEULS) for (const tab of ECRANS) for (const largeur of LARGEURS) {
      const nom = `${plan} · ${tab} · ${largeur}`;
      try {
        const { ctx, pg, erreurs } = await ouvrir(nav, PLANS[plan], tab, largeur);
        const o = await lire(pg, tab);
        await pg.screenshot({ path: path.join(CAPTURES, `${plan}-${tab}-${largeur}.png`) }).catch(() => {});
        if (FERMES.has(plan)) {
          dit((o.porte === 'ferme' || (o.carte && o.carte.forme === 'calculs-ferme')) && o.carte && o.carte.raison === 'compta' && o.carte.cible === 'pro' && !o.ecranMonte && o.gabaritFaux === 0, `${nom} : la carte « dès 19,99 € » à la place de l'écran`, JSON.stringify({ porte: o.porte, carte: o.carte, monte: o.ecranMonte, gabaritFaux: o.gabaritFaux }));
          dit(o.nMontants === 0, `${nom} : aucun montant en euros dans la page (hors prix de la carte), même caché`, JSON.stringify(o.montants));
          dit(!o.apercu && o.deborde <= 0, `${nom} : pas de carte d'aperçu par-dessus, rien ne déborde`, JSON.stringify({ apercu: o.apercu, d: o.deborde }));
        } else {
          dit(o.porte == null && !o.carte && o.nMontants > 0, `${nom} : l'écran monté, ses montants lus, aucune carte`, JSON.stringify({ porte: o.porte, n: o.nMontants, m: o.montants.slice(0, 2) }));
        }
        dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 160)); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`${ko === 0 ? '✅' : '❌'} porte-compta : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPTURES}`);
  process.exit(ko === 0 ? 0 : 1);
})();
