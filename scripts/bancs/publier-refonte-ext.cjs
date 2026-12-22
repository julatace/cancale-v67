// ═══════════════════════════════════════════════════════════
//  BANC — L'EXTENSION PENDANT UNE PUBLICATION (21 déc., ext. 5.750 `publierfrise` ; docs/passation/2026-12-21-publier-refonte.md)
//  Julien : « créer une publication c'est de la merde », « pas du tout guidé ». Deux surfaces, le VRAI code, base INVENTÉE :
//   É. L'ÉCRAN PLEIN sur vinted.fr (vrm-ui.js + vrm-action.js) rendu sur les états que pose le VRAI fond (background.js en VM :
//      `poserAction` puis `poserDepotAction` — jamais un état écrit à la main) :
//        É1 pendant : Photos ✓, Catégorie ✓, Titre en cours (chaque champ sur SA preuve) ; le geste d'un AUTRE compte n'y est pas ;
//        É2 ce qui reste pour lui : « Vérifie la catégorie » ;
//        É3 « Valider » refusé : « Vinted a refusé Valider », SA raison, le geste ; puis l'action finie ⇒ l'écran s'en va ;
//        É4 une autre sorte d'action (republier) : aucun dépôt posé ni montré ;
//   F. LE PANNEAU « À publier » (vrm-badge.js + vrm-publier.js, le VRAI fond par `_pont-panneau.cjs`) : la fiche marque ce que VRM a
//      rempli (« Rempli par VRM » / « À vérifier »), le bilan, la frise de SA publication (Envoi ✓ Photos ✓ Brouillon… ; « En ligne »
//      jamais posé ici) ; aucune pilule (rayon ≤ 12), cibles ≥ 40, rien ne déborde.
//  390 (tactile) et 1512, clair et sombre. `--prouve` : chaque mutation sur une COPIE de l'extension (BANC_EXT) ⇒ le banc DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const PROUVE = process.argv.includes('--prouve');
const RACINE0 = path.join(__dirname, '..', '..');

const MUTATIONS = {   // [fichier de l'extension, [[avant, après]]]
  'ecran-sans-depot': ['vrm-action.js', [['if (depotDe(a)) return depotHtml(a);', '']]],
  'fond-sans-champs': ['background.js', [["else if (k === 'champ' && d && CHAMPS_DEPOT_ECRAN.includes(d.champ)) { finirCours(); p.champs[d.champ] = 'cours'; }", "else if (k === 'champ') return;"]]],
  'fond-refus-muet': ['background.js', [["if (d && d.etat === 'refus') p.raison = String(d.raison || '').slice(0, 200);", '']]],
  'fond-melange': ['background.js', [["if (!a || a.sorte !== 'deposer' || String(a.uid || '') !== String(uid || '')) return;", 'if (!a) return;']]],
  'panneau-sans-marques': ['vrm-publier.js', [["return v === 'sur' ? 'vrm' : v === 'verifier' ? 'verifier' : '';", "return '';"]]],
  'panneau-en-ligne-sans-relecture': ['vrm-publier.js', [["else if (t.etat === 'en-cours') jusqua(et.brouillon ? 'enligne' : et.photos ? 'brouillon' : 'photos', 'cours');", "else if (t.etat === 'en-cours') { for (const p of P) o[p] = 'fait'; }"]]],
  'panneau-pilules': ['vrm-publier.js', [['.pb-retour { min-width: 44px; min-height: 44px; border: 0; border-radius: 12px;', '.pb-retour { min-width: 44px; min-height: 44px; border: 0; border-radius: 999px;']]],
};

if (PROUVE) {
  // Chaque mutation : une copie de l'extension, le banc relancé dessus (BANC_EXT), qui DOIT rougir.
  const src = process.env.BANC_EXT || path.join(RACINE0, 'vinted-sync-extension');
  let vues = 0;
  for (const [mut, [fichier, paires]] of Object.entries(MUTATIONS)) {
    const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-pr-ext-'));
    for (const f of fs.readdirSync(src)) { const s = path.join(src, f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(dst, f)); }
    let s = fs.readFileSync(path.join(dst, fichier), 'utf8'); let ok = true;
    for (const [de, vers] of paires) { if (!s.includes(de)) { ok = false; break; } s = s.split(de).join(vers); }
    let rouge = !ok;
    if (ok) {
      fs.writeFileSync(path.join(dst, fichier), s);
      try { execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { BANC_EXT: dst, BANC_TAILLES: '390-dark', SHOTS: path.join(os.tmpdir(), 'banc-pr-ext-prouve') }), stdio: 'pipe', timeout: 600000 }); }
      catch (_) { rouge = true; }
    }
    try { fs.rmSync(dst, { recursive: true, force: true }); } catch (_) {}
    if (rouge) vues++;
    console.log((rouge ? '✅' : '❌') + ` mutation « ${mut} »${ok ? '' : ' (non appliquée)'} ⇒ ${rouge ? 'rouge' : 'VERT — le banc ne la voit pas'}`);
  }
  console.log(`\n${vues === Object.keys(MUTATIONS).length ? '✅' : '❌'} banc publier-refonte-ext --prouve : ${vues}/${Object.keys(MUTATIONS).length} mutations vues`);
  process.exit(vues === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { chromium } = require('playwright');
const P = require('./_pont-panneau.cjs');
const EXT = P.EXT;
const { faireFond } = require(path.join(P.RACINE, 'scripts', '_fond-vm.cjs'));
const SORTIE = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-refonte-ext');
fs.mkdirSync(SORTIE, { recursive: true });
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };

// ── É. Les états de l'écran plein, posés par le VRAI fond ──
async function etatsDuFond() {
  const F = faireFond({ src: path.join(EXT, 'background.js'), connecte: '111', lignes: { main: {} } });
  const C = F.ctx;
  const lire = async () => JSON.parse(JSON.stringify((await C.chrome.storage.local.get('vrmActionEnCours')).vrmActionEnCours || null));
  const T0 = Date.now();
  await C.poserAction({ actif: true, enCours: true, sorte: 'deposer', uid: '111', fait: 0, total: 1, debut: T0 - 20000, item: { id: 'f41', num: '41' } });
  await C.poserDepotAction('111', 'f41', 'photos', { n: 4 });
  await C.poserDepotAction('111', 'f41', 'champ', { champ: 'categorie' });
  await C.poserDepotAction('111', 'f41', 'champ', { champ: 'titre' });
  await C.poserDepotAction('222', 'f41', 'champ', { champ: 'prix' });   // un AUTRE compte : rien ne doit s'y mélanger
  const pendant = await lire();
  for (const c of ['description', 'marque', 'taille', 'couleurs', 'colis', 'etat', 'prix']) await C.poserDepotAction('111', 'f41', 'champ', { champ: c });
  await C.poserDepotAction('111', 'f41', 'brouillon', {});
  await C.poserDepotAction('111', 'f41', 'reste', { aFinir: ['la catégorie'] });
  const reste = await lire();
  await C.poserDepotAction('111', 'f41', 'valider', { etat: 'cours' });
  await C.poserDepotAction('111', 'f41', 'valider', { etat: 'refus', raison: 'Vinted a refusé : le prix est sous le minimum de la catégorie.' });
  const refus = await lire();
  await C.poserAction({ actif: true, enCours: true, sorte: 'republier', uid: '111', fait: 0, total: 1, debut: T0, item: { id: '7001', num: '12' } });
  await C.poserDepotAction('111', '7001', 'champ', { champ: 'titre' });
  const autre = await lire();
  return { pendant, reste, refus, autre };
}
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title></head><body style="margin:0;font:16px system-ui;background:#fff"><main style="padding:24px;height:2000px"><h1>Vendre un article (banc)</h1></main></body></html>';
const FAUX_CHROME = (etat) => `(() => {
  const att = Element.prototype.attachShadow; Element.prototype.attachShadow = function (i) { return att.call(this, Object.assign({}, i, { mode: 'open' })); };   // le banc lit l'ombre (fermée en vrai)
  const store = { vrmActionEnCours: ${JSON.stringify(etat)} };
  const ecouteurs = [];
  window.__poser = (a) => { const old = store.vrmActionEnCours; store.vrmActionEnCours = a; for (const f of ecouteurs) try { f({ vrmActionEnCours: { oldValue: old, newValue: a } }, 'local'); } catch (_) {} };
  window.chrome = { runtime: { id: 'banc', lastError: null, getURL: (p) => 'chrome-extension://banc/' + p,
      sendMessage: (m, cb) => { if (typeof cb !== 'function') return; if (m && m.action === 'etat') { setTimeout(() => cb({ ok: true, action: JSON.parse(JSON.stringify(store.vrmActionEnCours)) }), 5); return; } setTimeout(() => cb({ ok: true }), 5); } },
    storage: { local: { get: (k, cb) => { const o = {}; for (const x of [].concat(k)) if (x in store) o[x] = JSON.parse(JSON.stringify(store[x])); setTimeout(() => cb(o), 1); }, set: (o, cb) => { Object.assign(store, o); if (cb) cb(); } },
      onChanged: { addListener: (f) => ecouteurs.push(f) } } };
})();`;
const LIRE_ECRAN = () => {
  const h = document.getElementById('vrm-action'); const r = h && h.shadowRoot; if (!r) return null;
  const d = r.querySelector('.depot');
  const mal = []; const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [R, G, B] = m.slice(1).map((x) => x / 255); const mx = Math.max(R, G, B), mn = Math.min(R, G, B), dd = mx - mn; if (dd < 0.25) return false;
    let hh = mx === R ? ((G - B) / dd) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; hh = (hh * 60 + 360) % 360; return (hh >= 15 && hh <= 50) || (hh >= 260 && hh <= 320) || hh < 12 || hh > 345; };
  if (d) for (const el of [d, ...d.querySelectorAll('*')]) { const c = getComputedStyle(el); for (const k of ['backgroundColor', 'color']) if (interdite(c[k])) mal.push(k + ':' + c[k]); }
  return { depot: d ? d.getAttribute('data-depot') : null,
    champs: d ? Object.fromEntries([...d.querySelectorAll('[data-depot-champ]')].map((l) => [l.getAttribute('data-depot-champ'), l.getAttribute('data-etat')])) : {},
    reste: d ? [...d.querySelectorAll('[data-depot-reste]')].map((l) => l.textContent.trim()) : [],
    valider: d && d.querySelector('[data-depot-valider]') ? { k: d.querySelector('[data-depot-valider]').getAttribute('data-depot-valider'), t: d.querySelector('[data-depot-valider]').textContent.replace(/\s+/g, ' ').trim() } : null,
    rayon: d ? parseFloat(getComputedStyle(d).borderTopLeftRadius) : null, teintes: [...new Set(mal)].slice(0, 4),
    debord: d ? d.scrollWidth > d.clientWidth + 1 : false, couvre: (() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && e.id === 'vrm-action'; })() };
};
async function ecran(nav, etats, L) {
  const nom = `É${L.largeur}-${L.theme}`;
  const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), ACT = fs.readFileSync(path.join(EXT, 'vrm-action.js'), 'utf8');
  const voir = async (etat, n) => {
    const ctx = await nav.newContext({ viewport: { width: L.largeur, height: L.largeur === 390 ? 844 : 900 }, colorScheme: L.theme, hasTouch: L.largeur === 390, isMobile: L.largeur === 390, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
    await pg.route('https://www.vinted.fr/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE }));
    await pg.addInitScript(FAUX_CHROME(Object.assign({}, etat, { maj: Date.now(), debut: Date.now() - 20000 })));
    await pg.goto('https://www.vinted.fr/items/new');
    await pg.addScriptTag({ content: UI }); await pg.addScriptTag({ content: ACT });
    await pg.waitForTimeout(900);
    const e = await pg.evaluate(LIRE_ECRAN);
    if (n) await pg.screenshot({ path: path.join(SORTIE, `${n}-${L.largeur}-${L.theme}.png`) });
    return { ctx, pg, e, erreurs };
  };
  { const { ctx, e, erreurs } = await voir(etats.pendant, 'e1-pendant');
    dit(e && e.depot === 'f41' && e.champs.photos === 'faite' && e.champs.categorie === 'faite' && e.champs.titre === 'encours' && !('prix' in e.champs), `${nom} É1 pendant : Photos ✓, Catégorie ✓, Titre en cours (sur les preuves) ; le prix d'un AUTRE compte n'y est pas`, e);
    dit(e && e.couvre && e.rayon <= 12.5 && !e.teintes.length && !e.debord, `${nom} É1 l'écran couvre la page ; rayon ≤ 12, ni orange ni rouge, rien ne déborde`, e);
    dit(!erreurs.length, `${nom} É1 aucune erreur`, erreurs); await ctx.close(); }
  { const { ctx, e } = await voir(etats.reste, 'e2-reste');
    dit(e && Object.keys(e.champs).length === 10 && Object.values(e.champs).every((x) => x === 'faite') && e.reste.length === 1 && /catégorie/.test(e.reste[0]), `${nom} É2 tous les champs ✓, puis ce qui reste pour lui : « Vérifie la catégorie »`, e);
    await ctx.close(); }
  { const { ctx, pg, e } = await voir(etats.refus, 'e3-refus');
    dit(e && e.valider && e.valider.k === 'refus' && /prix est sous le minimum/.test(e.valider.t) && e.valider.t.length > 70, `${nom} É3 « Valider » refusé : dit, avec SA raison et le geste`, e);
    await pg.evaluate((a) => window.__poser(Object.assign({}, a, { actif: false, enCours: false, maj: Date.now(), fin: { at: Date.now(), raison: 'fini' } })), etats.refus);
    let parti = false; for (let i = 0; i < 40 && !parti; i++) { await pg.waitForTimeout(100); parti = !(await pg.evaluate(() => { const x = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!x && x.id === 'vrm-action'; })); }
    dit(parti, `${nom} É3 puis l'action finie : l'écran s'en va (rien de coincé)`, parti);
    await ctx.close(); }
  { const { ctx, e } = await voir(etats.autre, null);
    dit(!etats.autre.depot && e && !e.depot, `${nom} É4 une autre sorte d'action (republier) : aucun dépôt posé ni montré`, { d: etats.autre.depot, e });
    await ctx.close(); }
}

// ── F. Le panneau « À publier » : marques, bilan, frise ──
async function panneau(nav, L) {
  const nom = `F${L.largeur}-${L.theme}`;
  const FA = await import('file://' + path.join(P.RACINE, 'src/enAttente/fileAussi.js'));
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  const f41 = { id: 'ea41aaaaa', numero: '41', origine: 'en-attente', titre: 'Nike Air Max 90 blanches 42', description: 'Portées deux fois, semelle propre.', categorie: 'Hommes > Chaussures > Baskets', catalogId: '1242', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 65,
    creeAt: new Date(Date.now() - 3600e3).toISOString(), depot: { photos: ['p1'], couverture: 'p1' }, remplisVRM: { marque: 'sur', taille: 'sur', etat: 'verifier', categorie: 'sur' } };
  const j = FA.faDemande({ site: 'vinted', brouillon: f41.id, numero: '41', compte: P.UID }, null, Date.now() - 600e3, cleNum);
  Object.assign(j.job, { etat: 'en-cours', maj: Date.now(), etapes: { photos: Date.now() - 5000 } });
  const ARBRE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }] }] }] };
  const m = await P.monde({ lignes: { vrm_aussi_file: { v: 1, rev: 1, jobs: { [j.cle]: j.job } }, vinted_catalogue: { corps: JSON.stringify(ARBRE) }, studio_photos_41: { numero: '41', photos: [{ id: 'p1', img: 'data:image/jpeg;base64,' + Buffer.from('x').toString('base64') }] } },
    store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const main = m.f.lignes.main.data || m.f.lignes.main; main.vrm_fiches_neuves = { [f41.id]: f41 };
  const C = m.f.ctx; C.relaisSessionOwner = async () => P.OWNER; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.aussiFileTick = async () => ({});   // le banc juge l'affichage : la file ne tourne pas ici
  const cfg = L.largeur === 390 ? { largeur: 390, hauteur: 844, mobile: true } : { largeur: 1512, hauteur: 900 };
  const tt = await P.ouvrir(nav, m, Object.assign({}, cfg, { scheme: L.theme, url: 'https://www.vinted.fr/catalog?vrm=panneau&page=publier' }));
  const sr = (sel, fn) => tt.pg.evaluate(({ sel, fn }) => { const h = document.getElementById('vrm-badge'); const el = h && h.shadowRoot && h.shadowRoot.querySelector(sel); if (!el) return false; new Function('el', fn)(el); return true; }, { sel, fn });
  const LIRE = () => { const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; if (!r) return null; const q = (s) => r.querySelector(s);
    const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).display !== 'none');
    const f = q('[data-pret-fiche]');
    const ctl = f ? [...f.querySelectorAll('button, input, select, textarea')].filter(vis).filter((b) => !b.closest('.pb-fil') && !b.closest('summary') && b.type !== 'checkbox') : [];
    const pil = f ? [...f.querySelectorAll('button, .pb-champ, .pb-frise, .pb-bilan')].filter(vis).filter((b) => !b.matches('.vu-btn')).filter((b) => { const rr = b.getBoundingClientRect(); const rad = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0; return rad > 12.5 && Math.abs(rr.width - rr.height) > 2; }).map((b) => (b.className || b.tagName) + ':' + getComputedStyle(b).borderTopLeftRadius + ':' + b.textContent.trim().slice(0, 20)) : [];
    return { fiche: f ? f.getAttribute('data-pret-fiche') : null, liste: !!q('[data-pret-ouvrir]'),
      marques: Object.fromEntries([...r.querySelectorAll('[data-pret-marque]')].map((x) => [x.getAttribute('data-pret-ligne'), x.getAttribute('data-pret-marque')])),
      textes: [...r.querySelectorAll('[data-pret-marque-txt]')].map((x) => x.textContent.trim()),
      bilan: q('[data-pret-bilan]') ? q('[data-pret-bilan]').getAttribute('data-pret-bilan') : null,
      frise: q('[data-pret-frise]') ? q('[data-pret-frise]').getAttribute('data-pret-frise') : null,
      petits: ctl.filter((b) => b.getBoundingClientRect().height < 40).map((b) => (b.getAttribute('data-pret-champ') || b.className || b.tagName) + ':' + Math.round(b.getBoundingClientRect().height)),
      pilules: [...new Set(pil)].slice(0, 5), debord: document.documentElement.scrollWidth > innerWidth };
  };
  const attendre = async (cond, max = 10000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await tt.pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await tt.pg.waitForTimeout(100); } return e; };
  try {
    if (L.theme === 'dark') await tt.pg.evaluate(() => { document.body.style.background = '#121212'; });
    let a = await attendre((e) => e.liste, 12000);
    if (!a || !a.liste) { await tt.montrer(); a = await attendre((e) => e.liste, 8000); }
    await sr('[data-pret-ouvrir="ea41aaaaa"]', 'el.click()');
    a = await attendre((e) => e.fiche === 'ea41aaaaa', 6000);
    await tt.pg.waitForTimeout(400); a = await tt.pg.evaluate(LIRE);
    dit(a && a.marques.marque === 'vrm' && a.marques.taille === 'vrm' && a.marques.etat === 'verifier' && a.marques.categorie === 'vrm' && a.textes.length >= 4, `${nom} F1 chaque champ que VRM a rempli est marqué (« Rempli par VRM » · « À vérifier »)`, a);
    dit(a && a.bilan === '4/1', `${nom} F1 le bilan : « 4 champs remplis · 1 à vérifier »`, a && a.bilan);
    dit(a && a.frise === 'fait,fait,cours,attente', `${nom} F2 la frise de SA publication : Envoi ✓ Photos ✓ Brouillon en cours, « En ligne » jamais posé ici`, a && a.frise);
    dit(a && !a.pilules.length, `${nom} F3 aucune pilule (rayon ≤ 12) hors des boutons partagés du v4 (`.vu-btn`, ronds exprès, audit-extension-v4)`, a && a.pilules);
    dit(a && !a.petits.length && !a.debord, `${nom} F3 cibles ≥ 40 dans la fiche, rien ne déborde`, a && { p: a.petits, d: a.debord });
    await tt.pg.screenshot({ path: path.join(SORTIE, `f1-panneau-${L.largeur}-${L.theme}.png`) });
    dit(!tt.erreurs.length, `${nom} F aucune erreur de page`, tt.erreurs);
  } finally { await tt.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const tailles = (process.env.BANC_TAILLES || '390-dark,390-light,1512-dark,1512-light').split(',').map((x) => { const [l, t] = x.split('-'); return { largeur: Number(l), theme: t }; });
  try {
    let etats = null;
    try { etats = await etatsDuFond(); } catch (e) { dit(false, 'le fond pose les états', e && e.stack); }
    for (const L of tailles) {
      if (etats) try { await ecran(nav, etats, L); } catch (e) { dit(false, `É${L.largeur}-${L.theme} interrompu`, e && e.stack); }
      try { await panneau(nav, L); } catch (e) { dit(false, `F${L.largeur}-${L.theme} interrompu`, e && e.stack); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc publier-refonte-ext : ${ok} verts, ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
