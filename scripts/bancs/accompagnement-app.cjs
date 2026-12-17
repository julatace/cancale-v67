// ════════════════════════════════════════════════════════════════════════════
//  BANC « accompagnement-app » (17 déc.) — la couche d'accompagnement DANS l'app (récit : docs/passation/2026-12-17-accompagnement-app.md).
//  Base INVENTÉE (harnais `_ux-harnais.cjs` et `design-passe.cjs`, rien ne sort). Il MESURE (data-*, jamais un libellé) :
//   N  COMPTE NEUF, RIEN — « Premiers pas » porte « Tes premiers gestes » : prix d'achat et bordereau « attend », statut URSSAF
//      « à faire », AUCUN coché ; au téléphone, chaque onglet (Aujourd'hui, Annonces, Ventes, Achats, Argent) a son « ? » juste
//      après le grand titre, et le toucher ouvre la feuille d'aide de l'écran ; aucune astuce sur une liste vide.
//   P  EN PARTIE — statut choisi, un article sans prix, deux colis à poster : URSSAF coché, prix et bordereau « à faire ».
//   F  TOUT RÉGLÉ — les trois gestes faits : cochés ; « Premiers pas » et les astuces éteints (Paramètres → Aide) : sur Aujourd'hui
//      rien ne se montre (aucune carte), sur Annonces aucune astuce ; les deux interrupteurs sont là, à l'interrupteur partagé.
//   X  PAS SU — la base ne répond pas (503) : les trois gestes disent « pas su », jamais « à faire » ni « fait ».
//   A  L'ASTUCE — une liste d'annonces au doigt, compte neuf : l'astuce du glisser se montre UNE fois, avec la liste ; « OK » la
//      range ; rechargée, elle ne revient pas ; à l'ordinateur (souris) jamais.
//  Chaque fois : aucune erreur de page ; cibles touchées ≥ 44 px.
//  `BANC_DIST` (un autre build : avant/après), `LARGEURS=390,1512`, `THEMES=clair,sombre`, `PARTIES=N,P,F,X,A`, `SHOTS=<dossier>`.
//  `BANC_MUTATION=aide` cache le « ? » (N doit rougir) ; `BANC_MUTATION=astuce` cache l'astuce (A doit rougir).
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5400 + Math.floor(Math.random() * 400));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'N,P,F,X,A');
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUTATION = { aide: '[data-v3-aide]{display:none!important}', astuce: '[data-astuce]{display:none!important}' }[MUTATION] || '';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const LIMITE = Number(process.env.BANC_LIMITE_PARTIE) || 400000;
const essaie = async (nom, f) => { try { await Promise.race([f(), new Promise((_, k) => setTimeout(() => k(new Error('partie trop longue')), LIMITE))]); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const NEUF = () => new Date(Date.now() - 3600e3).toISOString();
const AIDES_OFF = (x = {}) => ({ v: 1, off: { visite: true, glossaire: true, conseil: true, ...x }, vues: {} });
const PLATEFORMES = { sites: ['vinted'], at: iso(0) };
const main = (extra = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF(), vrm_plateformes_affichees: PLATEFORMES, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...extra });
const ABO = { ok: true, statut: 'trialing', finPeriode: new Date(Date.now() + 3 * 864e5).toISOString(), acces: true, configure: true };
const api = (u) => {
  if (/email-rattacher/.test(u) && /mode=preuves/.test(u)) return { body: { ok: true, cloisonnee: true, adresses: {} } };
  if (/\/api\/compte/.test(u) && /mode=abonnement/.test(u)) return { body: ABO };
  return null;
};
const mut = async (pg) => { if (CSS_MUTATION) await pg.addInitScript((css) => { const f = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }, CSS_MUTATION); };
const gestes = (pg) => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-pp-gestes] [data-pp-etape]')].map((r) => [r.getAttribute('data-pp-etape'), r.getAttribute('data-pp-etat')])));
const attendre = (pg, f, ms = 20000) => H.attendre(pg, f, ms);
const gestesLus = (pg) => attendre(pg, async () => { const g = await gestes(pg); return Object.keys(g).length === 3 && !Object.values(g).includes('lecture'); });

async function ouvrirH(nav, W, th, base, tab, extra = {}) {
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab, creeLe: NEUF(), api, ...extra });
  await mut(o.pg);
  return o;
}

// ── N : compte neuf, rien ───────────────────────────────────────────────────
async function partieN(nav, W, th) {
  const v = `${W}-${th}`;
  { const o = await ouvrirH(nav, W, th, { lignes: [main()], comptes: [], panne: null }, 'premierspas');
    await gestesLus(o.pg);
    const g = await gestes(o.pg);
    dit(g.prix === 'attend' && g.bordereau === 'attend' && g.urssaf === 'afaire', `N1 ${v} rien : prix et bordereau « attend », URSSAF « à faire »`, g);
    dit(!Object.values(g).includes('fait'), `N2 ${v} rien reçu ⇒ aucun geste coché`, g);
    await capture(o.pg, `N-premiers-pas-${v}`);
    dit(!o.journal.erreurs.length, `N3 ${v} aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close(); }
  if (W >= 600) return;
  for (const [tab, cle] of [['journee', 'journee'], ['annonces', 'annonces'], ['ventes', 'ventes'], ['achats', 'achats'], ['compta', 'compta']]) {
    const o = await ouvrirH(nav, W, th, { lignes: [main()], comptes: [], panne: null }, tab);
    await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-v3-tete] h1')), 20000);
    await o.pg.waitForTimeout(1500);
    const r = await o.pg.evaluate((cle) => {
      const b = document.querySelector(`[data-v3-aide] [data-aide-ouvrir="${cle}"]`);
      const vis = !!b && b.getBoundingClientRect().width > 0 && getComputedStyle(b).display !== 'none' && b.checkVisibility && b.checkVisibility({ checkVisibilityCSS: true });
      const r = b ? b.getBoundingClientRect() : null;
      const h1 = document.querySelector('[data-v3-tete] h1'), hr = h1 ? h1.getBoundingClientRect() : null;
      return { vis, w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, apresTitre: !!(r && hr && r.left >= hr.right - 2 && Math.abs((r.top + r.bottom) / 2 - (hr.top + hr.bottom) / 2) < 14), astuce: !!document.querySelector('[data-astuce]') };
    }, cle);
    dit(r.vis && r.apresTitre, `N4 ${v} ${tab} : le « ? » juste après le grand titre`, r);
    dit(!r.vis || (r.w >= 44 && r.h >= 44), `N5 ${v} ${tab} : le « ? » se touche (≥ 44 px)`, r);
    dit(!r.astuce, `N6 ${v} ${tab} : aucune astuce sur un écran vide`, r);
    if (r.vis) {
      await o.pg.click(`[data-v3-aide] [data-aide-ouvrir="${cle}"]`);
      const ouvert = await attendre(o.pg, () => o.pg.evaluate((cle) => !!document.querySelector(`[data-aide-feuille="${cle}"]`), cle), 15000);
      dit(!!ouvert, `N7 ${v} ${tab} : le « ? » ouvre la feuille d'aide de l'écran`);
      await o.pg.waitForTimeout(600);
      await capture(o.pg, `N-aide-${tab}-${v}`);
    } else dit(false, `N7 ${v} ${tab} : le « ? » ouvre la feuille d'aide de l'écran`, 'pas de « ? »');
    dit(!o.journal.erreurs.length, `N8 ${v} ${tab} : aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close();
  }
}

// ── P : en partie ───────────────────────────────────────────────────────────
async function partieP(nav, W, th) {
  const v = `${W}-${th}`;
  const o = await ouvrirH(nav, W, th, { lignes: [main({ vinted_regime: 'micro', vinted_annonce_numeros: { a1: { numero: '1', title: 'Article essai' }, a2: { numero: '2', title: 'Article deux' } }, vinted_buyprice_by_num: {}, vrm_colis_aposter: { total: 2, at: Date.now() } })], comptes: [], panne: null }, 'premierspas');
  await gestesLus(o.pg);
  const g = await gestes(o.pg);
  dit(g.urssaf === 'fait' && g.prix === 'afaire' && g.bordereau === 'afaire', `P1 ${v} statut choisi, articles sans prix, colis à poster : URSSAF coché, prix et bordereau à faire`, g);
  await capture(o.pg, `P-premiers-pas-${v}`);
  dit(!o.journal.erreurs.length, `P2 ${v} aucune erreur de page`, o.journal.erreurs);
  await o.pg.context().close();
}

// ── F : tout réglé ──────────────────────────────────────────────────────────
async function partieF(nav, W, th) {
  const v = `${W}-${th}`;
  const fait = { vinted_regime: 'micro', vinted_annonce_numeros: { a1: { numero: '1', title: 'Article essai' } }, vinted_buyprice_by_num: { 1: '20' }, vinted_bords_printed: { t1: iso(0) } };
  { const o = await ouvrirH(nav, W, th, { lignes: [main(fait)], comptes: [], panne: null }, 'premierspas');
    await gestesLus(o.pg);
    const g = await gestes(o.pg);
    dit(g.prix === 'fait' && g.bordereau === 'fait' && g.urssaf === 'fait', `F1 ${v} prix posé, bordereau imprimé, statut choisi : les trois cochés`, g);
    await capture(o.pg, `F-premiers-pas-${v}`);
    await o.pg.context().close(); }
  // Éteints : la carte d'Aujourd'hui (même compte neuf, même « rien ») ne se montre pas.
  for (const coupe of [false, true]) {
    const o = await ouvrirH(nav, W, th, { lignes: [main({ ...fait, vrm_aides_accueil: AIDES_OFF(coupe ? { premiersPas: true, astuces: true } : {}) })], comptes: H.COMPTE, panne: null }, 'journee');
    await o.pg.waitForTimeout(9000);
    const n = await o.pg.evaluate(() => document.querySelectorAll('[data-pp-carte], [data-pp-carte-place]').length);
    if (coupe) { dit(n === 0, `F2 ${v} « Premiers pas » éteint (Paramètres → Aide) : rien sur Aujourd'hui`, n); await capture(o.pg, `F-aujourdhui-eteint-${v}`); }
    else dit(n >= 1, `F2b ${v} (témoin) allumé, compte neuf pas fini : la carte est là`, n);
    await o.pg.context().close();
  }
  // Les deux interrupteurs, l'interrupteur partagé (src/natif/Rangee.jsx → Interrupteur).
  { const o = await ouvrirH(nav, W, th, { lignes: [main(fait)], comptes: [], panne: null }, 'settings', { query: '&reglage=aides-accueil' });
    await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-aide-bascule="premiersPas"]')), 20000);
    const r = await o.pg.evaluate(() => ['astuces', 'premiersPas'].map((a) => { const el = document.querySelector(`[data-aide-bascule="${a}"]`); return el ? { a, role: el.getAttribute('role'), classe: el.className, on: el.checked } : { a, absent: true }; }));
    dit(r.every((x) => !x.absent && x.role === 'switch' && /n-(interrupteur|switch)/.test(x.classe)), `F3 ${v} Paramètres → Aide : « Astuces des gestes » et « Premiers pas », à l'interrupteur partagé`, r);
    if (!r[1].absent) {
      await o.pg.click('[data-aide-bascule="premiersPas"]', { force: true });
      await o.pg.waitForTimeout(500);
      const off = await o.pg.evaluate(() => { try { const m = JSON.parse(localStorage.getItem('vrm_aides_accueil') || 'null'); return !!(m && m.off && m.off.premiersPas); } catch (_) { return null; } });
      dit(off === true, `F4 ${v} toucher l'interrupteur « Premiers pas » l'éteint (rangé dans les aides du compte)`, off);
    }
    await o.pg.evaluate(() => { const el = document.querySelector('[data-reglages-aides-accueil]'); if (el) el.scrollIntoView({ block: 'center' }); });
    await capture(o.pg, `F-reglages-aide-${v}`);
    await o.pg.context().close(); }
}

// ── X : pas su ──────────────────────────────────────────────────────────────
async function partieX(nav, W, th) {
  const v = `${W}-${th}`;
  const o = await ouvrirH(nav, W, th, { lignes: [main({ vinted_regime: 'micro' })], comptes: [], panne: 'base' }, 'premierspas');
  await attendre(o.pg, async () => { const g = await gestes(o.pg); return Object.keys(g).length === 3 && Object.values(g).every((x) => x !== 'lecture'); }, 30000);
  const g = await gestes(o.pg);
  dit(Object.keys(g).length === 3 && Object.values(g).every((x) => x === 'passu'), `X1 ${v} base injoignable : les trois gestes « pas su » (ni « fait », ni « à faire »)`, g);
  await capture(o.pg, `X-premiers-pas-${v}`);
  await o.pg.context().close();
}

// ── A : l'astuce ────────────────────────────────────────────────────────────
async function partieA(nav, W, th) {
  const v = `${W}-${th}`;
  const P = require('./design-passe.cjs');
  P.SESSION.user.created_at = NEUF();
  const b = P.base();
  b.main[0].data.vrm_aides_accueil = AIDES_OFF();
  const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=annonces' });
  await mut(o.pg);
  await o.pg.waitForSelector('[data-eg-ecran] [data-ad-v4], [data-eg-liste], .n-v4a-liste', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(5000);
  const lire = () => o.pg.evaluate(() => { const a = document.querySelector('[data-astuce="annonces"]'); const ok = a && a.querySelector('[data-astuce-ok]'); const r = ok ? ok.getBoundingClientRect() : null;
    return { vis: !!a && a.getBoundingClientRect().height > 0 && (!a.checkVisibility || a.checkVisibility({ checkVisibilityCSS: true })), okH: r ? Math.round(r.height) : 0, okW: r ? Math.round(r.width) : 0, liste: !!document.querySelector('[data-eg-ecran]') }; });
  const r = await lire();
  if (W < 600) {
    dit(r.vis, `A1 ${v} compte neuf, au doigt : l'astuce du glisser est là, avec la liste`, r);
    dit(!r.vis || (r.okH >= 44 && r.okW >= 44), `A2 ${v} « OK » se touche (≥ 44 px)`, r);
    await capture(o.pg, `A-annonces-astuce-${v}`);
    if (r.vis) { await o.pg.click('[data-astuce-ok]'); await o.pg.waitForTimeout(400); }
    dit(!(await lire()).vis, `A3 ${v} « OK » la range`);
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(8000);
    dit(!(await lire()).vis, `A4 ${v} rechargée : elle ne revient pas (vue, une fois pour de bon)`);
  } else dit(!r.vis, `A5 ${v} à la souris : jamais d'astuce de glisser`, r);
  dit(!o.erreurs.length, `A6 ${v} aucune erreur de page`, o.erreurs);
  await o.ctx.close();
  // Éteintes (Paramètres → Aide) : jamais.
  if (W < 600) {
    const b2 = P.base(); b2.main[0].data.vrm_aides_accueil = AIDES_OFF({ astuces: true });
    const o2 = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: b2, url: '/?tab=annonces' });
    await o2.pg.waitForTimeout(9000);
    const n = await o2.pg.evaluate(() => document.querySelectorAll('[data-astuce]').length);
    dit(n === 0, `A7 ${v} astuces éteintes : aucune`, n);
    await o2.ctx.close();
  }
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de build : ' + DIST); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  let srvP = null;
  if (PARTIES.includes('A')) { const P = require('./design-passe.cjs'); srvP = P.srv; await new Promise((r) => srvP.listen(P.PORT, r)); }
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const th of THEMES) {
    if (PARTIES.includes('N')) await essaie(`N ${W}-${th}`, () => partieN(nav, W, th));
    if (PARTIES.includes('P')) await essaie(`P ${W}-${th}`, () => partieP(nav, W, th));
    if (PARTIES.includes('F')) await essaie(`F ${W}-${th}`, () => partieF(nav, W, th));
    if (PARTIES.includes('X')) await essaie(`X ${W}-${th}`, () => partieX(nav, W, th));
    if (PARTIES.includes('A')) await essaie(`A ${W}-${th}`, () => partieA(nav, W, th));
  }
  await nav.close(); srv.close(); if (srvP) srvP.close();
  console.log(`\n${ok} OK, ${ko} KO${ko ? '\n  ' + rouges.join('\n  ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
