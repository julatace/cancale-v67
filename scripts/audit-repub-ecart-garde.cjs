#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : SON ÉCART ENTRE DEUX ARTICLES EST CELUI QU'IL A CHOISI ; UNE GARDE QUI ALLONGE L'ATTENTE EST DITE (<garde-dite-regle>)
//
//  Julien, 31 déc. (photo, extension 5.822.1, 6 BD, « 0 sur 6 », « Prochaine · dans 39 min 39 ») : « j'avais mis huit minutes de
//  délai entre chaque et ça m'a mis 40 minutes, c'est beaucoup trop, c'est n'importe quoi ».
//  Mesuré sur le VRAI background.js (scripts/_fond-vm.cjs, faux Vinted, données inventées) : SON écart est tenu (8 min ⇒ 8 min,
//  la mise en ligne — 2 min depuis le 31 déc., 15 avant — court EN PARALLÈLE, jamais ajoutée) ; les ~40 min venaient d'une GARDE de discrétion
//  (« la même série vient de passer sur un autre compte » : 20 à 60 min tirées, `blocagePartage`), rangée par `atelierRepubTick`
//  comme une attente SANS article — la carte ne disait que « Prochaine · dans 39 min ». La garde reste ; elle est DITE.
//   E1  écart fixe 8 min : le 1er article part tout de suite ; entre deux articles, 8 min (± 2 s), jamais l'écart + le délai de
//       mise en ligne (2 min ± 20 %, 31 déc.), jamais ~40 min ;
//   E2  écart au hasard 6–10 min : chaque écart dans [6 min ; 10 min 59 s] (la plage promise) ;
//   E3  (31 déc., <ecart-a-lui-regle>, Julien : « le délai est beaucoup trop long, corrige ça ») — CHANGÉ : la garde « même série
//       sur un autre compte » (20 à 60 min) NE S'AJOUTE PLUS à une série qu'il a lancée dans l'atelier : une autre série finie il y
//       a 1 min (écart tiré 41 min) ⇒ le 1er article part TOUT DE SUITE et le suivant 8 min après (SON écart). Avant ce changement
//       ce cas vérifiait l'inverse (« la garde TIENT ») : c'est la décision de Julien qui a changé, pas la force d'une garde ;
//   E3b un compte à la fois TIENT : le TOUR d'un autre compte qui agit EN CE MOMENT (verrou partagé, 5 min encore) ⇒ rien ne part,
//       l'attente porte SON motif (`quoi: 'autre-compte'`) et SON heure (≤ 5 min), la voix de la série le dit en une ligne ;
//   E4  frein de VRM après un refus de Vinted : même loi (« Vinted a refusé une republication… »).
//  La carte rendue (le vrai vrm-badge.js) : banc scripts/bancs/ext-repub-carte-une.cjs, état « garde-serie ».
//  `AUDIT_BG=<background.js>` `AUDIT_UI=<vrm-ui.js>` jugent une autre copie (le code d'avant : rouge). `--prouve` : chaque mutation rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const BG0 = process.env.AUDIT_BG || path.join(EXT, 'background.js');
const UI0 = process.env.AUDIT_UI || path.join(EXT, 'vrm-ui.js');
const MUTATIONS = {
  muette: ['ui', 'const g = pv ? null : gardeSerie(a, now);', 'const g = null;'],
  quoi: ['bg', "a2.attente = { code: String(r.code || '').slice(0, 40), ...(r.quoi ? { quoi: String(r.quoi).slice(0, 30) } : {}), raison:", "a2.attente = { code: String(r.code || '').slice(0, 40), raison:"],
  ecart: ['bg', 'a2.prochain = Date.now() + min * 60000 + ', 'a2.prochain = Date.now() + min * 5 * 60000 + '],
  cumul: ['bg', 'a2.prochain = Date.now() + min * 60000 + ', 'a2.prochain = Date.now() + (r && Number(r.jusqua) > Date.now() ? Number(r.jusqua) - Date.now() : 0) + min * 60000 + '],
  ecartlui: ['bg', "const serieLui = sorte === 'republier' && await serieAtelierDe(u, opts.cle).catch(() => false);", 'const serieLui = false;'],
  tour: ['bg', "return { quoi: 'autre-compte', ms: Math.min(Number(v.jusqua) - t, VERROU_COMPTE_MS) };", 'return null;'],
  premier: ['bg', "etat: 'cours', prochain: now, lanceLe: now, paires: {} }, extra", "etat: 'cours', prochain: now + prep.espacement.min * 60000, lanceLe: now, paires: {} }, extra"],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let BG = BG0, UI = UI0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [quel, a, b] = MUTATIONS[mut]; const src = quel === 'ui' ? UI0 : BG0; const s = fs.readFileSync(src, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const out = path.join(os.tmpdir(), `repub-ecart-${mut}-${process.pid}-${path.basename(src)}`); fs.writeFileSync(out, s.split(a).join(b));
  if (quel === 'ui') UI = out; else BG = out;
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const MIN = 60000, UID = '111';
const JETON = 'jeton-page-banc-0123456789';
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg'];
const IDS = ['9101', '9102', '9103', '9104', '9105', '9106'];
function monter(o = {}) {
  const lignes = { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, vinted_item_details: {} };
  for (const id of IDS) lignes[`coffre_${UID}_${id}`] = { id, title: 'BD inventée ' + id, price: 12, desc: 'Album en très bon état.', photos: PHOTOS };
  if (o.partage) lignes.discretion_partagee = o.partage;
  let n = 500, d = 88000;
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true, ...(o.store || {}) }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && m && IDS.includes(m[1])) return { status: 200, body: { item: { id: Number(m[1]), title: 'BD inventée ' + m[1], description: 'Album en très bon état.', price: '12.0', currency: 'EUR', catalog_id: 2320, package_size_id: 1, color_ids: [], isbn: '9999999999', item_attributes: [{ code: 'condition', ids: [3] }] } } };
      if (e.methode === 'GET' && m) return { status: 200, body: { item: { id: Number(m[1]), is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0 } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { d++; return { status: 200, body: { draft: { id: d } } }; }
      if (e.methode === 'POST' && /completion$/.test(e.chemin)) return { status: 200, body: { item: { id: d } } };
      if (e.methode === 'POST' && /\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const brouillons = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /item_upload\/drafts$/.test(v.chemin)).length;
// « Lancer » tel que le panneau l'envoie : la VRAIE pose de la série (`atelierDemarrer`, appelée par `atelierLancer`), qui lance
//    elle-même le premier tour ; on attend que ce tour finisse (`_atelierEnVol`), sans jamais avancer l'horloge.
async function lancer(f, espacement) {
  const r = await f.ctx.atelierDemarrer(UID, { ids: IDS.slice(), espacement, photo: null, options: {}, reponses: {} });
  if (!(r && r.ok)) throw new Error('atelierDemarrer : ' + JSON.stringify(r));
  for (let k = 0; k < 400; k++) { const t = await f.ctx.atelierRepubTick(Date.now()); if (t && t.etat !== 'en-vol') return t; await new Promise((ok) => setTimeout(ok, 20)); }
  throw new Error('le premier tour ne finit pas');
}
const lireA = (f) => JSON.parse(JSON.stringify(f.store.vrmAtelierRepub || null));
async function avancer(f) { const x = lireA(f); x.prochain = Date.now() - 1; await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: x }); return f.ctx.atelierRepubTick(Date.now()); }
function voix(a) {
  const ctx = { console, setTimeout, clearTimeout, Intl, Date, Math }; ctx.globalThis = ctx; ctx.navigator = { language: 'fr-FR' };
  vm.runInNewContext(fs.readFileSync(UI, 'utf8'), ctx);
  return { U: ctx.VRM_UI, v: ctx.VRM_UI.serieVoix(a) };
}
(async () => {
  console.log('E1 · écart fixe 8 min : SON écart, rien d’ajouté');
  { const f = monter(); await lancer(f, { mode: 'fixe', min: 8, max: 8 });
    const a1 = lireA(f), p1 = a1 && a1.paires[IDS[0]];
    dit(brouillons(f) === 1 && p1 && p1.etape === 'planifiee' && a1.i === 1, 'le 1er article part TOUT DE SUITE (« La première commence tout de suite »)', JSON.stringify(a1 && { i: a1.i, p1, n: brouillons(f) }));
    const gap1 = a1 ? a1.prochain - Date.now() : NaN, du1 = p1 ? Number(p1.du) - Date.now() : NaN;
    dit(p1 && p1.etape === 'planifiee' && du1 > 1.5 * MIN && du1 < 2.5 * MIN, 'la mise en ligne est planifiée à SON délai (2 min ± 20 %, décision du 31 déc. ; 15 min avant)', JSON.stringify(p1));
    const gaps = [gap1];
    for (let k = 1; k < IDS.length; k++) { const r = await avancer(f); const a = lireA(f); if (k < IDS.length - 1) gaps.push(a.prochain - Date.now()); if (!(r && r.fait)) { gaps.push(NaN); break; } }
    dit(gaps.length === 5 && gaps.every((g) => g >= 8 * MIN - 2000 && g <= 8 * MIN + 2000), 'entre deux articles : 8 min (± 2 s), jamais l’écart + la mise en ligne, jamais ~40 min', gaps.map((g) => (g / MIN).toFixed(2)).join(' · '));
    dit(brouillons(f) === 6 && lireA(f).etat === 'finie', 'les 6 articles partent, la série finit', `${brouillons(f)} ${lireA(f).etat}`); }
  console.log('E2 · écart au hasard 6–10 min : dans la plage promise');
  { const f = monter(); await lancer(f, { mode: 'aleatoire', min: 6, max: 10 });
    const gaps = [lireA(f).prochain - Date.now()];
    for (let k = 1; k < IDS.length - 1; k++) { await avancer(f); gaps.push(lireA(f).prochain - Date.now()); }
    dit(gaps.every((g) => g >= 6 * MIN - 2000 && g <= 10 * MIN + 59000 + 2000), 'chaque écart dans [6 min ; 10 min 59 s]', gaps.map((g) => (g / MIN).toFixed(2)).join(' · ')); }
  console.log('E3 · une autre série vient de finir sur un autre compte : SON écart, pas 20 à 60 min de plus');
  { const t = Date.now();
    const f = monter({ partage: { series: { republier: { uid: '222', dernier: t - MIN, ecart: 41 * MIN, at: t - MIN } } } });
    await lancer(f, { mode: 'fixe', min: 8, max: 8 });
    const a = lireA(f), p1 = a && a.paires && a.paires[IDS[0]];
    dit(brouillons(f) === 1 && p1 && p1.etape === 'planifiee', 'le 1er article part TOUT DE SUITE (aucune garde « même série » ajoutée)', JSON.stringify({ n: brouillons(f), p1, att: a && a.attente }));
    const reste = a.prochain - Date.now();
    dit(reste >= 8 * MIN - 2000 && reste <= 8 * MIN + 2000, 'le suivant : 8 min (± 2 s), jamais ~40 min', (reste / MIN).toFixed(2));
    await avancer(f); const a2 = lireA(f), g2 = a2.prochain - Date.now();
    dit(brouillons(f) === 2 && g2 >= 8 * MIN - 2000 && g2 <= 8 * MIN + 2000, 'le 2ᵉ part à son heure, puis 8 min encore', `${brouillons(f)} ${(g2 / MIN).toFixed(2)}`); }
  console.log('E3b · un compte à la fois : le TOUR d’un autre compte qui agit maintenant tient, et il est DIT');
  { const t = Date.now();
    const f = monter({ partage: { verrous: { vinted: { uid: '222', nav: 'autre', jusqua: t + 5 * MIN, at: t - MIN } } } });
    await lancer(f, { mode: 'fixe', min: 8, max: 8 });
    const a = lireA(f), att = (a && a.attente) || {};
    dit(brouillons(f) === 0 && !(a.paires && a.paires[IDS[0]]), 'le tour d’un autre compte TIENT : rien ne part', `${brouillons(f)} ${JSON.stringify(att)}`);
    const reste = a.prochain - Date.now();
    dit(reste > 4.5 * MIN && reste < 5.6 * MIN, 'la série attend la fin de CE tour (~5 min), pas 20 à 60 min', (reste / MIN).toFixed(2));
    dit(att.code === 'discretion' && att.quoi === 'autre-compte' && Number(att.jusqua) === Number(a.prochain), 'l’attente porte SON motif (`quoi: autre-compte`) et SON heure', JSON.stringify(att));
    let V = null; try { V = voix(a); } catch (e) { V = { err: String(e && e.message) }; }
    const v = V && V.v;
    dit(v && v.k === 'entre' && v.garde === 'compte' && /\d\d:\d\d/.test(v.phrase), 'la voix de la série nomme la garde en une ligne (`garde: compte`, son heure)', JSON.stringify(v && { k: v.k, garde: v.garde, phrase: v.phrase }) || (V && V.err));
    dit(v && !/^Prochain[e]? · dans/.test(v.phrase), 'jamais « Prochaine · dans N min » muet', v && v.phrase); }
  console.log('E4 · frein de VRM après un refus de Vinted : même loi');
  { const f = monter({ store: { vrmFreinRepub: { [UID]: { jusqua: Date.now() + 30 * MIN, restreint: false, status: 400, at: Date.now() - MIN, sorte: 'miseEnLigne' } } } });
    await lancer(f, { mode: 'fixe', min: 8, max: 8 });
    const a = lireA(f); let V = null; try { V = voix(a); } catch (e) { V = { err: String(e && e.message) }; }
    const v = V && V.v, T = V && V.U ? V.U.T : () => '';
    dit(brouillons(f) === 0 && a.attente && a.attente.code === 'frein-refus', 'le frein TIENT : rien ne part', JSON.stringify(a.attente));
    dit(v && v.garde === 'frein' && v.phrase.includes(T('sr_garde_frein')), 'la carte dit le frein, en une ligne', v && v.phrase); }
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-ecart-garde : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
