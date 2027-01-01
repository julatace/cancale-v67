require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
//  LA SAISIE EN SÉRIE DES PRIX D'ACHAT S'OUVRE — ET SE VOIT — DEPUIS LES ÉCRANS NATIFS (22 déc. 2026, saisie-serie-prix)
//  CLAUDE.md §5 : « le chiffre faux est la porte pour le corriger ». Sur main (22 déc.), la feuille naissait dans l'écran
//  Annonces d'hier, monté CACHÉ (display:none) : aucune porte ne la montrait. Audit : scripts/audit-saisie-serie-prix.cjs.
//  390 × 844 tactile et 1512 × 950, clair et sombre (THEMES=…), sur la base INVENTÉE de design-passe. Chaque porte :
//    P  Paramètres → « Prix d'achat » ;
//    A  Argent → le chiffre du coût d'achat (« N prix à saisir », « Prix connus N/M ») ; en début de mois, sans vente encore, la porte
//       est « Les saisir » des 6 derniers mois (le banc rougissait chaque 1er du mois) ;
//    V  Ventes → « Toutes » → « Coût d'achat · N/M renseignés » ;
//    F  Ventes → la fiche d'une vente sans prix → « Tous les prix d'achat à compléter » ;
//    E  (23 déc.) un vendeur eBay seul (aucun compte Vinted) : Paramètres → « Prix d'achat » ouvre la feuille et liste ses articles.
//  Mutation : `audit-saisie-serie-prix --mutations` (« hôte réservé aux comptes Vinted ») ; ce banc, sur un build de main
//  (`BANC_DIST`), est rouge en E.
//  La feuille VUE = `[data-fillbuy-feuille] .vrm-feuille` rendue (checkVisibility), dans l'écran, ≥ 120 px de haut, hors
//  du conteneur caché ; et rien n'est écrit dans `main` par la seule ouverture (aucun prix deviné).
//  `BANC_DIST=…` juge un autre build (main : rouge attendu). `SHOTS=dossier` garde les captures. Un banc ne meurt pas.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-saisie-serie');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); return c; };
const attendre = async (pg, f, ms = 20000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const feuilleVue = () => {
  const f = document.querySelector('[data-fillbuy-feuille] .vrm-feuille'); if (!f) return false;
  if (f.closest('.v2-cache, [hidden]')) return false;
  if (f.checkVisibility && !f.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
  const r = f.getBoundingClientRect(); if (!(r.height >= 120 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0)) return false;
  // Rien POSÉ dessus (une page poussée, une autre feuille) : le point au milieu de son haut est à elle.
  const x = Math.min(innerWidth - 2, Math.max(2, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(2, r.top + 40));
  const e = document.elementFromPoint(x, y); return !!(e && f.contains(e));
};
const premierVisible = (sels) => { for (const s of sels) for (const e of document.querySelectorAll(s)) { if (e.closest('.v2-cache, [hidden]')) continue; const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) { e.setAttribute('data-banc-porte', ''); return s; } } return null; };
const toucher = async (pg, sel, tel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (tel) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {}); };

async function porte(nav, { W, sombre, nom, url, avant = null, sels, shot, ebaySeul = false, lignes = false }) {
  const b = base(); b.garderEcritures = true;
  if (ebaySeul) {
    // (23 déc.) Un vendeur SANS compte Vinted (eBay seul, §2.11) : aucun compte, aucune ligne Vinted lue ; ses articles (fiches)
    // et ses prix restent. Sur main l'écran Annonces de Vinted n'est jamais monté : la demande n'était consommée par personne.
    b.accounts.length = 0;
    const m = b.main[0].data; m.vrm_plateformes_affichees = { sites: ['ebay'], at: '2026-11-01T10:00:00.000Z' };
    // Ses articles à la forme RÉELLE d'une fiche (`numero`, `title`) : la base inventée écrit `num`, que l'app ne complète
    // qu'à partir des annonces Vinted — qu'un vendeur eBay seul n'a pas.
    const F = m.vinted_annonce_numeros || {}; let i = 0;
    for (const k of Object.keys(F)) { const x = F[k] || {}; F[k] = { numero: String(x.numero || x.num || ''), numberedAt: x.numberedAt, title: x.title || `Article eBay ${++i}` }; }
    b.rows = b.rows.filter((r) => !/^(harvest_|coffre_|email_bord_|vinted_item_details)/.test(String(r.id)));
  }
  let o; try { o = await ouvrir(nav, { W, sombre, b, url, dsf: process.env.SHOTS ? 2 : 1 }); } catch (e) { dit(false, `${nom} : la page s'ouvre`, String(e && e.message).split('\n')[0]); return; }
  const { ctx, pg, erreurs, tel } = o;
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(3500); await sansToasts(pg);
    if (avant && (await avant(pg, tel)) === 'non-juge') { console.log(`  ⚪ ${nom} : non jugé — la base inventée ne publie pas le bénéfice (Argent n'a rien à compléter)`); return; }
    const ecritAvant = JSON.stringify(b.main[0].data.vinted_buyprice_by_num || {});
    let sel = null; await attendre(pg, (s) => { const f = (sels) => { for (const x of sels) for (const e of document.querySelectorAll(x)) { if (e.closest('.v2-cache, [hidden]')) continue; const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return x; } return null; }; return !!f(s); }, 15000, sels);
    sel = await pg.evaluate(premierVisible, sels);
    if (!dit(!!sel, `${nom} : la porte est là`, sels.join(' | '))) { await pg.screenshot({ path: path.join(SHOTS, `${shot}-sans-porte.png`) }).catch(() => {});
      console.log('     diag :', JSON.stringify(await pg.evaluate((ss) => ss.map((x) => [x, document.querySelectorAll(x).length]), sels).catch(() => null)), JSON.stringify(await pg.evaluate(() => ({ vn: [...document.querySelectorAll('[data-vn]')].map((e) => e.getAttribute('data-vn') + ':' + e.getAttribute('data-vn-onglet')).slice(0, 5), rangs: document.querySelectorAll('[data-vn-rang]').length, detail: document.querySelectorAll('[data-vn-detail], [data-vn-v4-plus-corps], [data-vn-gestes]').length, prixGeste: document.querySelectorAll('[data-vn-geste="prix-achat"]').length })).catch(() => null)));
      return; }
    await toucher(pg, '[data-banc-porte]', tel).catch(() => {});
    const vue = await attendre(pg, feuilleVue, 20000);
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SHOTS, `${shot}.png`) }).catch(() => {});
    dit(vue, `${nom} : la saisie en série s'ouvre et se VOIT (${sel})`);
    if (lignes) { const n = await pg.evaluate(() => document.querySelectorAll('[data-fillbuy-feuille] [data-fillbuy]').length); dit(n > 0, `${nom} : ses articles sans prix sont listés (${n})`); }
    dit(JSON.stringify(b.main[0].data.vinted_buyprice_by_num || {}) === ecritAvant, `${nom} : l'ouverture ne pose aucun prix`);
    dit(!erreurs.length, `${nom} : aucune erreur d'app`, erreurs);
  } catch (e) { dit(false, `${nom} : le contrôle a pu s'exécuter`, String(e && e.message).split('\n')[0]); }
  finally { await ctx.close().catch(() => {}); }
}

const versToutes = async (pg, tel) => {
  await attendre(pg, () => !!document.querySelector('[data-colis-onglet-choix="toutes"], [data-vn-toutes-ouvrir], [data-vn-v4-toutes]'), 15000);
  const s = await pg.evaluate(() => { for (const x of ['[data-colis-onglet-choix="toutes"]', '[data-vn-toutes-ouvrir]', '[data-vn-v4-toutes]']) { const e = [...document.querySelectorAll(x)].find((y) => y.getBoundingClientRect().height > 0 && !y.closest('.v2-cache')); if (e) { e.setAttribute('data-banc-toutes', ''); return x; } } return null; });
  if (s) { await toucher(pg, '[data-banc-toutes]', tel).catch(() => {}); await pg.waitForTimeout(2500); }
};
const versArgentCompta = async (pg, tel) => {
  const l = pg.getByText('Argent et factures', { exact: true }).first();
  await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (tel) await l.tap({ timeout: 8000 }).catch(() => {}); else await l.click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
};
const ouvrirGains = async (pg) => {
  // Le bénéfice d'Argent est PUBLIÉ par Ventes (`vrm_benefice_jours`, comme scripts/bancs/benefice-unique.cjs) : Ventes d'abord.
  await pg.goto(pg.url().replace(/\?.*$/, '?tab=cat_ventes'), { waitUntil: 'domcontentloaded' });
  const pub = await attendre(pg, () => { try { return !!JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); } catch (_) { return false; } }, 30000);
  if (!pub) return 'non-juge';
  await pg.goto(pg.url().replace(/\?.*$/, '?tab=compta'), { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000);
  await pg.evaluate(() => { for (const s of ['[data-compta-groupe="gains"]', '#compta-benefice']) { const d = document.querySelector(s); if (d && d.tagName === 'DETAILS') d.open = true; } });
  await pg.waitForTimeout(2000);
};
const versFicheSansPrix = async (pg, tel) => {
  for (let i = 0; i < 8; i++) {
    const s = await pg.evaluate((k) => { const r = [...document.querySelectorAll('[data-vn-rang]')].filter((x) => x.getBoundingClientRect().height > 0 && !x.closest('.v2-cache'))[k]; if (!r) return null; document.querySelectorAll('[data-banc-rang]').forEach((x) => x.removeAttribute('data-banc-rang')); /* (1er janv.) à l'ordinateur, le milieu de la ligne est le champ « Payé » : on touche le TITRE (la feuille de texte la plus longue) */ (r.querySelector('.n-rangee-titre') || [...r.querySelectorAll('*')].filter((e) => !e.children.length && e.getBoundingClientRect().height > 0).sort((a, b) => (b.textContent || '').length - (a.textContent || '').length)[0] || r).setAttribute('data-banc-rang', ''); return true; }, i);
    if (!s) return;
    await toucher(pg, '[data-banc-rang]', tel).catch(() => {}); await pg.waitForTimeout(1200);
    const la = await pg.evaluate(() => [...document.querySelectorAll('[data-saisie-serie-ouvrir="fiche"]')].some((e) => e.getBoundingClientRect().height > 0));
    if (la) return;
    if (tel) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(1200); }
  }
};

(async () => {
  await new Promise((r) => srv.listen(P.PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const W of LARG) for (const th of THEMES) {
    const sombre = th === 'sombre', v = `${W}-${th}`;
    console.log(`══ ${v}`);
    await porte(nav, { W, sombre, nom: 'P. Paramètres → Prix d\'achat', url: '/?tab=settings', avant: versArgentCompta, sels: ['[data-reglage-id="prixachat"]'], shot: `parametres-${v}` });
    await porte(nav, { W, sombre, nom: 'A. Argent → coût d\'achat', url: '/?tab=argent', avant: ouvrirGains, sels: ['[data-v2-porte="prix"]', '[data-arg-prix-connus]', '[data-benef-porte]', '[data-fu-mois6-porte]'], shot: `argent-${v}` });
    await porte(nav, { W, sombre, nom: 'V. Ventes → Coût d\'achat · N/M', url: '/?tab=ventes', sels: ['[data-saisie-serie-ouvrir="ventes"]'], shot: `ventes-${v}` });
    await porte(nav, { W, sombre, nom: 'E. vendeur eBay seul : Paramètres → Prix d\'achat', url: '/?tab=settings', avant: versArgentCompta, sels: ['[data-reglage-id="prixachat"]'], shot: `ebay-seul-${v}`, ebaySeul: true, lignes: true });
    await porte(nav, { W, sombre, nom: 'F. fiche d\'une vente sans prix', url: '/?tab=ventes', avant: versFicheSansPrix, sels: ['[data-saisie-serie-ouvrir="fiche"]'], shot: `fiche-${v}` });
  }
  await nav.close(); srv.close();
  console.log(ko ? `❌ saisie-serie-prix : ${ko} rouge(s), ${ok} vert(s) — captures : ${SHOTS}` : `✅ saisie-serie-prix : ${ok} verts — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
