// ════════════════════════════════════════════════════════════════════════════
//  BANC « parcours-essai » (23 déc. 2026, lot accueil-parcours) — le parcours de démarrage pendant l'essai, de l'inscription
//  à la fin de l'essai et au paiement simulé. Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort). Il MESURE (data-*) :
//   A  COMPTE NEUF, RIEN REÇU : « Premiers pas » porte UNE progression (mise en route + premiers gestes) ; les gestes Vinted
//      « attendent » l'extension ; aucun coché ; le compte à rebours de l'essai est là (`data-pe-essai`), discret.
//   B  DONNÉES REÇUES (extension branchée, dressing lu, 3 N°, 1 vente au bénéfice connu, 2 bordereaux, 1 republication,
//      4 messages aux favoris) : les 5 gestes cochés ; « Ce que VRM a déjà fait » dit 3 · 2 · 1 · 4 ; les preuves partent au
//      SERVEUR (POST mode=parcours, `faits`) ; UNE petite fête, rangée (`fete`), pas deux.
//   C  PAS SU (la lecture des favoris tombe en 500) : le geste dit « pas su », jamais coché ; sa ligne « — » ; le temps « au moins ».
//   F  FIN D'ESSAI (le serveur dit l'essai fini, plan Gratuit) sur Aujourd'hui : l'écran de fin, UNE fois ; « Rester sur
//      Gratuit » range `recapVu` ; rechargé avec `recapVu` : il ne revient pas.
//   P  PAIEMENT SIMULÉ : « Choisir mon offre » ouvre l'écran des offres (Paramètres → Abonnement), l'offre Tout VRM au centre ;
//      rien n'est payé sans son toucher.
//  `LARGEURS=390,1512`, `THEMES=clair,sombre`, `PARTIES=A,B,C,F,P`, captures dans scripts/bancs/captures/parcours-essai/.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5400 + Math.floor(Math.random() * 200));
const SORTIE = path.join(__dirname, 'captures', 'parcours-essai');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');   // sombre d'abord : l'apparence par défaut de VRM (noir du v4, celle de Julien)
const PARTIES = liste('PARTIES', 'A,B,C,F,P');
const SRC_APP = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8');
const VERSION = (SRC_APP.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || '5.655.0';
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a levé', String(e && e.message || e).slice(0, 300)); } };
const capture = async (pg, nom) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }).catch(() => {}); };
const iso = H.iso;
const NEUF = () => new Date(Date.now() - 3600e3).toISOString();
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const main = (extra = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: { sites: ['vinted'], at: iso(0) }, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...extra });
const ESSAI_EN_COURS = () => ({ debut: new Date(Date.now() - 3600e3).toISOString(), fin: new Date(Date.now() + 2.5 * 864e5).toISOString(), fini: false });
const ESSAI_FINI = () => ({ debut: new Date(Date.now() - 4 * 864e5).toISOString(), fin: new Date(Date.now() - 864e5).toISOString(), fini: true });
const abo = (plan) => ({ ok: true, statut: plan === 'pro' ? 'trialing' : '', plan, acces: true, configure: true, essaiServeur: null, droits: {}, quotas: {} });
const apiBase = (plan) => (u) => {
  if (/email-rattacher/.test(u)) return { body: { ok: true, cloisonnee: true, adresses: {} } };
  if (/\/api\/compte/.test(u) && /mode=abonnement/.test(u)) return { body: abo(plan) };
  return null;
};
// Le faux serveur du parcours : GET rend l'état ; POST le fusionne (comme api/_lib/parcours-essai.js) et le note.
async function serveurParcours(pg, etat) {
  const posts = [];
  await pg.route('**/api/compte?mode=parcours*', async (r) => {
    const req = r.request();
    if (req.method() === 'POST') {
      const d = JSON.parse(req.postData() || '{}'); posts.push(d);
      for (const [k, v] of Object.entries(d.faits || {})) if (!etat.parcours.faits[k]) etat.parcours.faits[k] = v;
      for (const f of [d.fete, ...(Array.isArray(d.fetes) ? d.fetes : [])]) if (f && !etat.parcours.fetes.includes(f)) etat.parcours.fetes.push(f);
      if (typeof d.masque === 'boolean') etat.parcours.masque = d.masque;
      if (d.recapVu === true && etat.essai && etat.essai.fini) etat.parcours.recapVu = new Date().toISOString();
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ...etat }) });
  });
  return posts;
}
const pont = (pg) => pg.addInitScript(([uid, v]) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: v });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: v, code: v, vrm: { ok: true, connecte: true, user_id: uid }, vinted: { uid: '9001', login: 'compte_essai' }, cmds: {} } });
  });
  post({ __vmr: 'ready', version: v });
}, [H.UID, VERSION]);
const sonde = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-premiers-pas]'); if (!p) return null;
  const gestes = Object.fromEntries([...p.querySelectorAll('[data-pe-etape]')].map((r) => [r.getAttribute('data-pe-etape'), r.getAttribute('data-pe-etat')]));
  const fait = Object.fromEntries([...p.querySelectorAll('[data-pe-fait-ligne]')].map((r) => [r.getAttribute('data-pe-fait-ligne'), r.getAttribute('data-pe-n')]));
  const t = p.querySelector('[data-pe-minutes]');
  return { parcours: p.getAttribute('data-parcours'), gestes, fait, minutes: t ? t.getAttribute('data-pe-minutes') : null, temps: t ? t.textContent : '',
    essai: (document.querySelector('[data-pe-essai]') || {}).getAttribute ? document.querySelector('[data-pe-essai]').getAttribute('data-pe-essai') : null,
    fetes: document.querySelectorAll('[data-pe-fete]').length,
    debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
});
const attendreGestes = (pg, f, ms = 15000) => H.attendre(pg, async () => { const s = await sonde(pg); return !!s && f(s); }, ms);
const DONNEES = () => ({
  vinted_annonce_numeros: { 1001: { numero: '1', title: 'Article A' }, 1002: { numero: '2', title: 'Article B' }, 1003: { numero: '3', title: 'Article C' }, 1004: { title: 'Sans N°' } },
  vinted_bords_printed: { 'tx1': iso(0.2), 'tx2': iso(0.1) },
  vrm_benefice_jours: { v: 4, plateformes: ['Vinted'], jours: { [new Date().toISOString().slice(0, 10)]: { n: 1, ca: 80, nCout: 1, cout: 40 } }, at: Date.now() },
});
const lignesDonnees = () => [
  main(DONNEES()),
  // La feuille « compte relié » déjà montrée (src/compteRelie.js) : sinon elle couvre l'écran mesuré.
  { id: 'vrm_comptes_relies', data: { bases: {}, connus: { 'vinted:9001': { at: Date.now() - 86400e3, accueilli: Date.now() - 86400e3, notifie: Date.now() - 86400e3 } } } },
  { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } },
  { id: 'vrm_repub_journal', data: { e: { '5550002': ['5550001', Date.now() - 3600e3, 2, 10, 'recreer'] } } },
  { id: 'favoris_reponses_9001_banc', data: { e: [{ t: Date.now() - 7200e3, i: 1001 }, { t: Date.now() - 7100e3, i: 1001 }, { t: Date.now() - 7000e3, i: 1002 }, { t: Date.now() - 6900e3, i: 1003 }] } },
];

async function ouvrirPP(nav, W, th, { lignes, comptes = [], etat, plan = 'pro', avecPont = false, tab = 'premierspas', panne = null }) {
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes, comptes, panne }, tab, creeLe: NEUF(), api: apiBase(plan) });
  const posts = await serveurParcours(o.pg, etat);
  if (avecPont) await pont(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  return { ...o, posts };
}

async function partieA(nav, W, th) {
  const T = `[A ${W} ${th}]`;
  const etat = { parcours: { faits: {}, fetes: [], masque: false, recapVu: null }, essai: ESSAI_EN_COURS() };
  const o = await ouvrirPP(nav, W, th, { lignes: [main()], etat });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 25000 }).catch(() => {});
  await attendreGestes(o.pg, (s) => Object.keys(s.gestes).length === 5 && !Object.values(s.gestes).includes('lecture'));
  const s = await sonde(o.pg);
  dit(!!s && Object.keys(s.gestes).length === 5, `${T} A1 les 5 premiers gestes sont dans « Premiers pas »`, s);
  dit(!!s && !Object.values(s.gestes).includes('fait'), `${T} A2 rien reçu ⇒ aucun geste coché`, s && s.gestes);
  dit(!!s && ['numeros', 'republier', 'favoris'].every((k) => s.gestes[k] === 'attend'), `${T} A3 sans extension, les gestes Vinted attendent`, s && s.gestes);
  const [n, tot] = String((s && s.parcours) || '0/0').split('/').map(Number);
  dit(tot >= 8 && n >= 0 && n < tot, `${T} A4 UNE progression (mise en route + gestes) : ${s && s.parcours}`, s && s.parcours);
  dit(!!s && /^j[1-3]$/.test(String(s.essai)), `${T} A5 le compte à rebours de l'essai, discret (${s && s.essai})`, s && s.essai);
  dit(!!s && !s.debord, `${T} A6 rien ne déborde`, s);
  dit(o.journal.erreurs.length === 0, `${T} A7 aucune erreur de page`, o.journal.erreurs);
  await capture(o.pg, `${W}-${th}-A-neuf`);
  await o.ctx.close();
}

async function partieB(nav, W, th) {
  const T = `[B ${W} ${th}]`;
  const etat = { parcours: { faits: {}, fetes: [], masque: false, recapVu: null }, essai: ESSAI_EN_COURS() };
  const o = await ouvrirPP(nav, W, th, { lignes: lignesDonnees(), comptes: H.COMPTE, etat, avecPont: true });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 25000 }).catch(() => {});
  await attendreGestes(o.pg, (s) => Object.values(s.gestes).filter((x) => x === 'fait').length === 5, 20000);
  await o.pg.waitForTimeout(1500);
  const s = await sonde(o.pg);
  dit(!!s && Object.values(s.gestes).every((x) => x === 'fait'), `${T} B1 données reçues ⇒ les 5 gestes cochés`, s && s.gestes);
  dit(!!s && s.fait.numeros === '3' && s.fait.colis === '2' && s.fait.republier === '1' && s.fait.favoris === '4', `${T} B2 « déjà fait » = 3 N° · 2 bordereaux · 1 republication · 4 messages`, s && s.fait);
  dit(!!s && Number(s.minutes) > 0, `${T} B3 le temps gagné estimé (${s && s.temps})`, s && s.temps);
  const faits = Object.assign({}, ...o.posts.map((p) => p.faits || {}));
  dit(['numeros', 'benefice', 'colis', 'republier', 'favoris'].every((k) => faits[k]), `${T} B4 les preuves rangées au serveur`, o.posts);
  const fetes = o.posts.filter((p) => p.fete || p.fetes);
  dit(fetes.length === 1 && (await o.pg.$$('[data-pe-fete]')).length <= 1, `${T} B5 UNE fête, même quand plusieurs étapes arrivent ensemble (les autres rangées « vues »)`, fetes);
  await capture(o.pg, `${W}-${th}-B-donnees`);
  await o.pg.evaluate(() => { const g = document.querySelector('[data-pe-fait]'); if (g) g.scrollIntoView({ block: 'center' }); });
  await o.pg.waitForTimeout(300);
  await capture(o.pg, `${W}-${th}-B-deja-fait`);
  dit(o.journal.erreurs.length === 0, `${T} B6 aucune erreur de page`, o.journal.erreurs);
  await o.ctx.close();
}

async function partieC(nav, W, th) {
  const T = `[C ${W} ${th}]`;
  const etat = { parcours: { faits: {}, fetes: ['extension', 'dressing', 'numeros', 'benefice', 'colis', 'republier'], masque: false, recapVu: null }, essai: ESSAI_EN_COURS() };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: lignesDonnees(), comptes: H.COMPTE, panne: null }, tab: 'premierspas', creeLe: NEUF(), api: apiBase('pro') });
  await serveurParcours(o.pg, etat);
  await pont(o.pg);
  await o.pg.route(/favoris_reponses_/, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne"}' }));
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 25000 }).catch(() => {});
  await attendreGestes(o.pg, (s) => s.gestes.favoris && s.gestes.favoris !== 'lecture' && s.gestes.numeros === 'fait', 20000);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  dit(!!s && s.gestes.favoris === 'passu', `${T} C1 favoris pas lus ⇒ « pas su », jamais coché`, s && s.gestes);
  dit(!!s && s.fait.favoris === '', `${T} C2 sa ligne dit « — »`, s && s.fait);
  dit(!!s && /moins/i.test(s.temps), `${T} C3 le temps se dit « au moins »`, s && s.temps);
  await o.ctx.close();
}

async function partieF(nav, W, th) {
  const T = `[F ${W} ${th}]`;
  const etat = { parcours: { faits: { extension: iso(3), numeros: iso(2) }, fetes: [], masque: false, recapVu: null }, essai: ESSAI_FINI() };
  const o = await ouvrirPP(nav, W, th, { lignes: lignesDonnees(), comptes: H.COMPTE, etat, plan: 'gratuit', tab: 'journee' });
  const vu = await H.attendre(o.pg, async () => !!(await o.pg.$('[data-pe-fin]')), 25000);
  dit(vu, `${T} F1 essai fini (dit par le serveur) ⇒ l'écran de fin sur Aujourd'hui`);
  await o.pg.waitForTimeout(900);
  const f = await o.pg.evaluate(() => { const d = document.querySelector('[data-pe-fin]'); if (!d) return null;
    return { plan: d.getAttribute('data-pe-fin'), lignes: [...d.querySelectorAll('[data-pe-fin-ligne]')].map((l) => l.getAttribute('data-pe-fin-ligne')), pleins: [...d.querySelectorAll('[data-n-variante="plein"], .sb-btn-plein')].length, euros: /€/.test(d.textContent) }; });
  dit(!!f && f.plan === 'gratuit' && f.lignes.length === 4, `${T} F2 l'écran dit ce que VRM a fait (4 lignes) et le Gratuit`, f);
  dit(!!f && f.pleins === 1, `${T} F3 UN bouton plein (choisir l'offre)`, f);
  dit(!!f && !f.euros, `${T} F4 aucun montant d'argent sur l'écran de fin (comptes seulement)`, f);
  await capture(o.pg, `${W}-${th}-F-fin-essai`);
  await o.pg.click('[data-pe-fin-rester]').catch(() => {});
  await o.pg.waitForTimeout(600);
  dit(o.posts.some((p) => p.recapVu === true) && !!etat.parcours.recapVu, `${T} F5 « Rester sur Gratuit » range « vu » au serveur`, o.posts);
  dit(!(await o.pg.$('[data-pe-fin]')), `${T} F6 l'écran se ferme`);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  await o.pg.waitForTimeout(4000);
  dit(!(await o.pg.$('[data-pe-fin]')), `${T} F7 rechargé : il ne revient jamais`);
  await o.ctx.close();
}

async function partieP(nav, W, th) {
  const T = `[P ${W} ${th}]`;
  const etat = { parcours: { faits: {}, fetes: [], masque: false, recapVu: null }, essai: ESSAI_FINI() };
  const o = await ouvrirPP(nav, W, th, { lignes: lignesDonnees(), comptes: H.COMPTE, etat, plan: 'gratuit', tab: 'journee' });
  await H.attendre(o.pg, async () => !!(await o.pg.$('[data-pe-fin-choisir]')), 25000);
  await o.pg.click('[data-pe-fin-choisir]').catch(() => {});
  // L'adresse est nettoyée par la coque (goto) : on lit l'écran ouvert, son grand titre.
  const ouvert = await H.attendre(o.pg, async () => o.pg.evaluate(() => [...document.querySelectorAll('h1, h2, [role=heading]')].some((h) => h.getBoundingClientRect().height > 0 && h.textContent.trim() === 'Abonnement')), 15000);
  dit(ouvert, `${T} P1 « Choisir mon offre » ouvre l'écran des offres (Abonnement)`, o.pg.url());
  dit(o.posts.some((p) => p.recapVu === true), `${T} P2 l'écran de fin est rangé « vu » (une fois)`, o.posts);
  dit(!o.journal.ecritures.some((e) => /checkout|stripe/i.test(e)), `${T} P3 rien n'est payé sans son toucher (aucun paiement lancé)`, o.journal.ecritures);
  await o.pg.waitForTimeout(1500);
  await capture(o.pg, `${W}-${th}-P-offres`);
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build d’abord'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const th of THEMES) {
    console.log(`\n── ${W} ${th}`);
    if (PARTIES.includes('A')) await essaie(`[A ${W} ${th}]`, () => partieA(nav, W, th));
    if (PARTIES.includes('B')) await essaie(`[B ${W} ${th}]`, () => partieB(nav, W, th));
    if (PARTIES.includes('C') && th === THEMES[0]) await essaie(`[C ${W} ${th}]`, () => partieC(nav, W, th));
    if (PARTIES.includes('F')) await essaie(`[F ${W} ${th}]`, () => partieF(nav, W, th));
    if (PARTIES.includes('P') && th === THEMES[0]) await essaie(`[P ${W} ${th}]`, () => partieP(nav, W, th));
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
