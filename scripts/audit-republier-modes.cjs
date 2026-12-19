#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : « À LA MAIN » OU « AUTOMATIQUE » (EN LIGNE → BROUILLON · EN LIGNE → EN LIGNE) — 15 déc., ext. 5.657 `repubmodes`
//
//  Julien, 15 déc. : « Je veux que dans republier, l'application demande si on veut mettre en brouillon et après on valide à
//  la main, ou alors qu'elle fait tout. Donc tu as republié à la main, manuellement, et non pas automatiquement, et dans
//  automatiquement tu as soit de en ligne à brouillon ou de en ligne à en ligne. »
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted, puis on lit l'app :
//   M1  « En ligne → brouillon » (`attendreValidation`) : lecture → attributs → photos → brouillon, puis RIEN — aucune
//       suppression, aucune mise en ligne planifiée ; le coffre dit « à valider » (attente, brouillon, pas supprimée)
//   M2  un second « En ligne → brouillon » de la MÊME annonce ne refait pas de brouillon (il attend SA validation)
//   M3  « Valider » : l'ancienne RELUE puis retirée (par la page), PUIS le brouillon en ligne — jamais l'inverse ; « fait »
//   M4  « Valider » sur une annonce qui n'attend rien ⇒ rien ne part ; sans confirmation ⇒ rien
//   M5  « Publier les brouillons » sur un brouillon qui attend = SA validation (l'ancienne d'abord), jamais la mise en ligne seule
//   M6  « En ligne → en ligne » (le défaut) : l'ordre de toujours, coffre → brouillon → suppression → mise en ligne planifiée
//   M7  la commande à distance : `mode` « brouillon » / « valider » seulement (tout autre refusé), la clé porte le mode ;
//       l'extension relie chaque mode à SON chemin
//   M8  l'app : UN « Republier » ouvre la feuille aux TROIS chemins (à la main ; automatique : brouillon, en ligne) ;
//       extension pas connectée ⇒ « Automatique » éteint, la raison ET le geste ; « à la main » reste
//   M9  l'app : « En ligne → brouillon » envoie `mode: 'brouillon'` sans confirmation (rien ne se défait) ; « Valider » et
//       « en ligne → en ligne » demandent SA confirmation (une suppression) ; le dernier choix retenu PAR LECTEUR
//  `AUDIT_BG=<chemin>` juge un autre background.js. `--mutation=nom` ; `--prouve` : chaque mutation doit rendre l'audit rouge.
//  Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
let BG = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension', 'background.js');
let SRC_CHOIX = path.join(RACINE, 'src', 'agir', 'ChoixRepublier.jsx');
let SRC_PORTE = path.join(RACINE, 'src', 'agir', 'porte.js');
let SRC_ADIST = path.join(RACINE, 'src', 'aDistance.js');
const MUTATIONS = {
  // extension
  'brouillon-supprime': ["...(attente ? { sansSuppression: true, attente: true } : {}) });\n      envoyes += Number(rq.envoyes) || 0;", "...(attente ? { attente: true } : {}) });\n      envoyes += Number(rq.envoyes) || 0;", 'bg'],
  'brouillon-publie': ['const versB = msg.versBrouillon === true || attente;', 'const versB = msg.versBrouillon === true;', 'bg'],
  'second-brouillon': ["if (ev.etat === 'a-valider' && msg.dupliquer !== true) {", "if (false) {", 'bg'],
  'valider-sans-attente': ["if (ev0.etat !== 'a-valider') { noterDiag('valider_pas_en_attente');", "if (false) { noterDiag('valider_pas_en_attente');", 'bg'],
  'publier-sans-valider': ["if (x && x.a === 'true' && String(x.d || '') === id && x.s !== 'true') {", 'if (false) {', 'bg'],
  'dist-ignore-mode': ["if (a && a.mode === 'valider') return Object.assign({ cmd: 'reprendreRepub'", "if (false) return Object.assign({ cmd: 'reprendreRepub'", 'bg'],
  // app
  'adist-mode-libre': ["if (mode !== 'brouillon' && mode !== 'valider' && mode !== 'vite' && mode !== 'horsligne') return { refus: 'arguments' };", '', 'adist'],
  'choix-sans-brouillon': ["'data-choix-republier-option': 'auto-horsligne'", "'data-choix-republier-option': 'auto-x'", 'choix'],
  'choix-ext-toujours': ['const autoOk = !!(ext && ext.ok && j.ok', 'const autoOk = !!(true', 'choix'],
  'brouillon-confirme': ["const confirmerSi = mode === 'brouillon' ? null : confirmer;", 'const confirmerSi = confirmer;', 'porte'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ M\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const lireSrc = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return ''; } };
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const cible = M[2] === 'bg' ? BG : M[2] === 'adist' ? SRC_ADIST : M[2] === 'choix' ? SRC_CHOIX : SRC_PORTE;
  const s = lireSrc(cible); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `mut-repub-modes-${argMut}-${process.pid}${path.extname(cible)}`);
  fs.writeFileSync(dest, s.split(M[0]).join(M[1]));
  if (M[2] === 'bg') BG = dest; else if (M[2] === 'adist') SRC_ADIST = dest; else if (M[2] === 'choix') SRC_CHOIX = dest; else SRC_PORTE = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Nike Air Max 1', description: 'nickel', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];

function monter() {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', title: 'Nike Air Max 1', price: 60, desc: 'Nickel, boîte d’origine', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  let n = 500;
  const etat = { ancienneSupprimee: false, enLigne: false };
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return etat.ancienneSupprimee ? { status: 404, body: {} } : { status: 200, body: MODELE };
      if (e.methode === 'GET' && /\/item_upload\/items\/88001$/.test(e.chemin)) return { status: 200, body: { item: { ...MODELE.item, id: 88001, is_draft: !etat.enLigne, photos: [{ id: 501, url: PHOTOS[0] }, { id: 502, url: PHOTOS[1] }], assigned_photos: [{ id: 501, orientation: 0 }, { id: 502, orientation: 0 }] } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { etat.enLigne = true; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) { etat.ancienneSupprimee = true; return { status: 200, body: {} }; }
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.etat = etat;
  return f;
}
const lettre = (v) => v.methode === 'GET' && /item_upload\/items\/9101$/.test(v.chemin) ? 'L' : v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'R' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?';
const seq = (f) => f.j.vinted.map(lettre).join('');
const vbDe = (f) => (f.lignes.coffre_111_9101 && f.lignes.coffre_111_9101.versBrouillon) || {};
const appel = async (fn) => { try { return await fn(); } catch (e) { return { erreur: String(e && e.stack || e).slice(0, 400) }; } };
const recreer = (f, extra = {}) => appel(() => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 54, titre: 'Nike Air Max 1', confirme: true, num: '41', ...extra }));

(async () => {
  console.log('M1–M2 · « En ligne → brouillon » : le brouillon, puis RIEN');
  const f = monter();
  const r = await recreer(f, { attendreValidation: true });
  dit(r && r.accepte === true && r.etape === 'fait' && r.brouillon === true && r.draftId === '88001', 'M1 le brouillon est rangé, la republication s’arrête là (« fait », brouillon)', JSON.stringify(r));
  dit(seq(f) === 'LAPPB', 'M1 lecture → attributs → photos → brouillon, et AUCUNE suppression (l’ancienne reste en ligne)', seq(f));
  dit(!f.j.vinted.some((v) => /delete$|completion$/.test(v.chemin)) && !Object.keys(f.store.vrmRepubAttente || {}).length, 'M1 ni suppression ni mise en ligne, rien de planifié', JSON.stringify(Object.keys(f.store.vrmRepubAttente || {})));
  const vb = vbDe(f);
  dit(vb.attente === true && vb.publier === false && vb.supprime === false && vb.etat === 'fait' && String(vb.draftId) === '88001' && vb.num === '41', 'M1 le coffre : « à valider » (attente, brouillon 88001, ancienne pas supprimée, N° 41 porté)', JSON.stringify({ a: vb.attente, p: vb.publier, s: vb.supprime, e: vb.etat, d: vb.draftId, n: vb.num }));
  dit(f.ctx.etatRepub(vb).etat === 'a-valider', 'M1 l’état lu : « a-valider » (geste : valider)', JSON.stringify(f.ctx.etatRepub(vb)));
  f.j.vinted.length = 0;
  const r2 = await recreer(f, { attendreValidation: true });
  dit(r2 && r2.accepte === false && r2.code === 'brouillon-attend' && f.j.vinted.filter((v) => v.methode !== 'GET').length === 0, 'M2 un second « brouillon » de la même annonce : refusé, rien n’est écrit chez Vinted', JSON.stringify(r2) + ' ' + seq(f));
  const r2b = await recreer(f, {});
  dit(r2b && r2b.accepte === false && r2b.code === 'brouillon-attend' && f.j.vinted.filter((v) => v.methode !== 'GET').length === 0, 'M2 « en ligne → en ligne » sur une annonce dont le brouillon attend : refusé aussi (jamais deux brouillons)', JSON.stringify(r2b));

  console.log('M3 · « Valider » : l’ancienne retirée, PUIS le brouillon en ligne');
  f.j.vinted.length = 0;
  const rv = await appel(() => f.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, valider: true, num: '41' }));
  const sv = seq(f);
  const iS = sv.indexOf('S'), iM = sv.indexOf('M'), iL = sv.indexOf('L');
  dit(iL === 0 && iS > iL && iM > iS, 'M3 ordre : l’ancienne RELUE, puis supprimée, puis le brouillon mis en ligne (jamais la mise en ligne avant)', sv);
  dit((sv.match(/S/g) || []).length === 1 && (sv.match(/B/g) || []).length === 0, 'M3 une seule suppression, aucun second brouillon', sv);
  dit(rv && rv.accepte === true && rv.etape === 'fait', 'M3 « fait » : le brouillon est en ligne', JSON.stringify(rv));
  const vb3 = vbDe(f);
  dit(vb3.supprime === true && vb3.attente === false && vb3.publier === true, 'M3 le coffre : ancienne supprimée, plus « à valider »', JSON.stringify({ s: vb3.supprime, a: vb3.attente, p: vb3.publier, e: vb3.etat }));
  const del = f.j.vinted.find((v) => /delete$/.test(v.chemin));
  dit(del && del.origine === 'page', 'M3 la suppression part de la PAGE vinted.fr (comme Vintex)', JSON.stringify(del && del.origine));

  console.log('M4 · « Valider » sans brouillon qui attend');
  { const g = monter(); g.j.vinted.length = 0;
    const r4 = await appel(() => g.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, valider: true }));
    dit(r4 && r4.accepte === false && g.j.vinted.filter((v) => v.methode !== 'GET').length === 0, 'M4 rien n’attend ⇒ refusé, aucune écriture chez Vinted', JSON.stringify(r4));
    // Une republication « en ligne → en ligne » arrêtée (brouillon rangé, l'ancienne pas encore retirée) n'est PAS un brouillon
    // à valider : « Valider » n'y touche pas (c'est « Reprendre », un autre geste).
    const k = monter(); k.lignes.coffre_111_9101.versBrouillon = { etat: 'a-publier', draftId: '88001', supprime: false, publier: true, methode: 'requetes', uid: '111', corps: '{}', at: new Date(Date.now() - 3600000).toISOString() };
    k.j.vinted.length = 0;
    const r4c = await appel(() => k.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true, valider: true }));
    dit(r4c && r4c.accepte === false && r4c.code === 'pas-a-valider' && k.j.vinted.filter((v) => v.methode !== 'GET').length === 0, 'M4 une republication « en ligne → en ligne » arrêtée n’est pas « à valider » : refusé, rien ne part', JSON.stringify(r4c) + ' ' + seq(k));
    const h = monter(); await recreer(h, { attendreValidation: true }); h.j.vinted.length = 0;
    const r4b = await appel(() => h.ctx.reprendreRepub({ uid: '111', id: '9101', valider: true }));
    dit(r4b && r4b.accepte === false && h.j.vinted.length === 0, 'M4 sans SA confirmation ⇒ rien ne part', JSON.stringify(r4b)); }

  console.log('M5 · « Publier les brouillons » sur un brouillon qui attend');
  { const g = monter(); await recreer(g, { attendreValidation: true }); g.j.vinted.length = 0;
    const r5 = await appel(() => g.ctx.publierBrouillon({ uid: '111', draftId: '88001', confirme: true }));
    const s5 = seq(g); const a = s5.indexOf('S'), b = s5.indexOf('M');
    dit(a >= 0 && b > a && r5 && r5.accepte === true, 'M5 c’est SA validation : l’ancienne retirée d’abord, puis le brouillon en ligne', s5 + ' ' + JSON.stringify(r5)); }

  console.log('M6 · « En ligne → en ligne » : la séquence de toujours');
  { const g = monter(); const r6 = await recreer(g, {});
    dit(seq(g) === 'LAPPBS' && r6 && r6.etape === 'attente' && Object.keys(g.store.vrmRepubAttente || {}).length === 1, 'M6 coffre → brouillon → suppression, mise en ligne planifiée (SON délai) — l’ordre n’est pas inversé', seq(g) + ' ' + JSON.stringify(r6));
    dit(vbDe(g).attente === false && vbDe(g).publier === true, 'M6 le coffre ne dit pas « à valider »', JSON.stringify(vbDe(g))); }

  console.log('M7 · la commande à distance');
  { const src = lireSrc(SRC_ADIST);
    const m = /\/\/ <a-distance-regle>[^\n]*\n([\s\S]*?)\/\/ <\/a-distance-regle>/.exec(src);
    let fx = null;
    try { fx = new Function((m ? m[1] : src).replace(/^export /gm, '') + '\nreturn { adistCommande, adistEmpreinte };')(); } catch (e) { fx = null; }
    const adistCommande = fx && ((d) => fx.adistCommande({ ...d, empreinte: fx.adistEmpreinte(d) }));
    const base = { v: 1, geste: 'republier', site: 'vinted', compte: '111', pour: '0123abcd-0000-4000-8000-000000000001', demandeLe: Date.now(), confirme: true };
    const c1 = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'brouillon' } });
    const c2 = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'valider' } });
    const c3 = adistCommande && adistCommande({ ...base, args: { id: '9101', mode: 'supprimer' } });
    const c0 = adistCommande && adistCommande({ ...base, args: { id: '9101' } });
    dit(c1 && c1.args && c1.args.mode === 'brouillon' && c2 && c2.args && c2.args.mode === 'valider' && c1.cle !== c2.cle && c0 && !c0.args.mode && c0.cle !== c1.cle, 'M7 « brouillon » et « valider » passent, chacun sa clé ; sans mode = en ligne → en ligne', JSON.stringify([c0, c1, c2]));
    dit(c3 && c3.refus, 'M7 tout autre mode est refusé (jamais deviné)', JSON.stringify(c3));
    const bg = lireSrc(BG);
    const fv = monter(); const cmdV = fv.ctx.commandeRepubMode && fv.ctx.commandeRepubMode('111', { id: '9101', mode: 'valider' }, { num: '41' });
    const cmdB = fv.ctx.commandeRepubMode && fv.ctx.commandeRepubMode('111', { id: '9101', mode: 'brouillon' }, {});
    const cmdE = fv.ctx.commandeRepubMode && fv.ctx.commandeRepubMode('111', { id: '9101' }, {});
    dit(/c\.geste === 'republier'\) return distSens\(await executerCommande\(commandeRepubMode\(/.test(bg) && cmdV && cmdV.cmd === 'reprendreRepub' && cmdV.valider === true && cmdV.num === '41' && cmdB && cmdB.cmd === 'recreerVinted' && cmdB.attendreValidation === true && cmdE && cmdE.cmd === 'recreerVinted' && !cmdE.attendreValidation, 'M7 l’extension : « valider » ⇒ `reprendreRepub` (valider) ; « brouillon » ⇒ `recreerVinted` (attendreValidation)'); }

  console.log('M8–M9 · la feuille de l’app');
  { const s = lireSrc(SRC_CHOIX).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    // (18 déc., republier-choix) « Automatique » = tout de suite · brouillon puis en ligne · laisser en brouillon (audit-republier-lancement).
    dit(['main', 'auto-vite', 'auto-enligne', 'auto-horsligne'].every((k) => s.includes(`'data-choix-republier-option': '${k}'`)), 'M8 la feuille offre les chemins : à la main ; automatique tout de suite · brouillon puis en ligne · laisser en brouillon');
    dit(/const autoOk = !!\(ext && ext\.ok && j\.ok/.test(s) && /indisponible=\{!autoOk\}/.test(s) && /texteRaison\(j\.verdict\)/.test(s), 'M8 « Automatique » éteint quand l’extension ne peut pas agir (la porte), avec la raison ET le geste');
    dit(/indisponible=\{!mainOk\}/.test(s) && !/mainOk = [^;]*j\.ok/.test(s), 'M8 « À la main » ne dépend pas de l’extension');
    // (17 déc., republier-simple) par la feuille : partir('brouillon') ; « en ligne » = l'écran de confirmation puis partir('')
    dit(/confirmer\('vite'\)/.test(s) && /confirmer\('horsligne'\)/.test(s) && /confirmer\(''\)/.test(s) && /setEcran\('confirmer'\)/.test(s) && /partir\(modeConf\)/.test(s) && /onExtension\(mode\)/.test(s), 'M8 chaque mode automatique appelle SON chemin (après SA confirmation)');
    dit(/vrm_republier_mode/.test(s) && /localStorage/.test(s) && /try\s*\{/.test(s), 'M9 le dernier choix est retenu pour CE lecteur (localStorage, lu sous try), la feuille s’ouvre toujours');
    const p = lireSrc(SRC_PORTE);
    dit(/const confirmerSi = mode === 'brouillon' \? null : confirmer;/.test(p) && /const avecMode = mode === 'brouillon' \|\| mode === 'valider' \|\| mode === 'vite' \|\| mode === 'horsligne';/.test(p) && /\.\.\.\(avecMode \? \{ mode \} : \{\}\)/.test(p), 'M9 « brouillon » part sans confirmation (rien ne se défait) ; « valider » / en ligne demandent SA confirmation ; le mode voyage dans la commande'); }

  console.log(`\n${ok}/${ok + ko} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
