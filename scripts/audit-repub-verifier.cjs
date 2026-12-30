// ════════════════════════════════════════════════════════════════════════════
//  LE CONTRÔLE AVANT DE LANCER UNE REPUBLICATION (20 nov., extension 5.410 — `repubverif`)
//
//  Julien : « les catégories sont parfois mal remplies et ça bloque côté Vinted ».
//  Mesuré (compteurs de l'extension chez lui, 20 nov.) : refus nommant la taille ×10 (+ photos
//  et taille ×1), les photos ×7, la description ×2 ; « listing restricted » ×1.
//
//  On EXÉCUTE le vrai background.js (`_fond-vm.cjs`) contre un faux Vinted de la forme de Vinted
//  (formulaire de l'annonce, grille `item_upload/attributes` de la catégorie, refus 422 par champ)
//  et la vraie règle de l'atelier (src/repubVerif.js). Données inventées (dépôt public).
//    V1  annonce complète : « ok », AUCUN geste chez Vinted (que des lectures)
//    V2  taille plus dans la grille, même libellé présent : « corrigée seule », montrée, et le départ
//        de la paire pose CETTE taille (jamais de secours après un refus)
//    V3  (30 déc., <copie-pure-regle>) taille introuvable dans la grille : la vérification NE BLOQUE PLUS (copie pure : seul un refus
//        réel de Vinted arrête) ; SA réponse, quand il en donne une, est encore posée ; une réponse hors grille n'est jamais posée
//    V4  catégorie refusée par Vinted (422, champ « category ») — 29 déc., le contrôle avant n'ouvre AUCUNE page :
//        V4a au départ, le BROUILLON refusé (422 sur la catégorie) arrête l'article avec SA raison et SON geste
//            (« Vinted refuse cette catégorie… »), dans l'ordre coffre → brouillon, et RIEN n'est supprimé ;
//        V4b ce refus est retenu : le contrôle suivant de CETTE annonce dit « à corriger », la catégorie demandée,
//            sans aucun geste ni page chez Vinted ; V4c une AUTRE annonce de la même catégorie aussi ;
//        V4d une annonce d'une autre catégorie reste « ok » (le refus ne déborde pas)
//    V5  annonce absente chez Vinted (404) : « absente », elle ne part pas
//    V6  la vérification demandée lit chaque annonce, et les lectures du départ passent toujours ensuite
//    V7  l'onglet ouvert sur un autre compte : rien n'est lu
//    V8  la règle de l'atelier : Lancer fermé tant qu'il reste « à corriger » ; « pas vérifiée » ne
//        bloque pas ; une réponse ne voyage qu'avec SA paire
//  `--prouve` : rouge sur origin/main ET par mutation.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SRC = arg('--src') ? path.resolve(arg('--src')) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const REGLE = arg('--regle') ? path.resolve(arg('--regle')) : path.join(RACINE, 'src', 'repubVerif.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + m); } else { ko++; if (!process.env.SILENCE) console.log('❌ ' + m + (d ? '  → ' + d : '')); } };
const nowISO = () => new Date().toISOString();
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg'];
const ITEM = (id, x = {}) => ({ id: Number(id), title: 'Basket test', description: 'Très bon état, boîte', price: { amount: '60.0', currency_code: 'EUR' }, currency: 'EUR', catalog_id: 2050, brand_id: 53, brand: 'Marque test',
  color_ids: [1], item_attributes: [{ code: 'size', ids: [791] }, { code: 'condition', ids: [2] }], package_size_id: 2, isbn: null, measurement_length: null, measurement_width: null, manufacturer: null, manufacturer_labelling: null, shipment_prices: { domestic: null }, is_draft: false, ...x });
const GRILLE = (tailles) => ({ attributes: [{ code: 'size', configuration: { required: true }, options: tailles.map(([id, t]) => ({ id, title: t })) }, { code: 'condition', configuration: { required: true }, options: [{ id: 2, title: 'Très bon état' }, { id: 6, title: 'Neuf' }] }] });
const GESTE = /\/(photos|drafts|delete|completion)(\/|$)|\/item_upload\/items\/?$/;

function monter({ items = {}, grille = () => ({ status: 200, body: GRILLE([[791, '42'], [792, '43']]) }), brouillon = () => ({ status: 200, body: { draft: { id: 88001 } } }), connecte = '111', lectures = 0, tailleCoffre = '42', chemin = null } = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: {} }, vrm_vinted_modele: {} };
  for (const id of Object.keys(items)) lignes[`coffre_111_${id}`] = { id, uid: '111', title: 'Basket test', price: 60, desc: 'Très bon état, boîte', photos: PHOTOS, size: tailleCoffre };
  const t = Date.now();
  const store = lectures ? { vrmLectures: { '111': Array.from({ length: lectures }, (_, i) => t - 1000 - i) } } : {};
  if (chemin === 'requetes') store.__repubRequetes = true;   // le chemin PAR DÉFAUT (requêtes de la page, 7 déc.)
  else if (chemin === 'formulaire') store.vrmRepubChemin = 'formulaire';
  const f = faireFond({ src: SRC, lignes, connecte, store, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const m = /\/api\/v2\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && m) { const it = items[m[1]]; return it === 404 ? { status: 404, body: {} } : it ? { status: 200, body: { item: it } } : { status: 404, body: {} }; }
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) { let cat = 0; try { cat = JSON.parse(e.corps).attributes[0].value[0]; } catch (_) {} return grille(cat); }
      if (e.methode === 'GET' && /\/item_upload\/colors$/.test(e.chemin)) return { status: 404, body: {} };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: 900 + Math.floor(Math.random() * 99) } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) { let d = null; try { d = JSON.parse(e.corps).draft; } catch (_) {} return brouillon(d); }
      if (e.methode === 'POST' && /\/items\/\d+\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      return { status: 404, body: {} };
    } });
  // Le chemin des requêtes part de la PAGE : son jeton (comme audit-repub-requetes-vintex), sinon rien ne part.
  if (chemin === 'requetes') { f.ctx.__vrmPausesVues = []; f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-page-banc-0123456789' } : null), scripts: [] }; }
  return f;
}
// ⚠️ 29 déc. (Julien : « j'ai appuyé sur Republier pour aller faire les réglages, ça m'a ouvert un onglet ») : le contrôle avant ne
//   touche à AUCUNE page ; la grille des tailles n'y vient que du CACHE, appris quand la page de Vinted la demande elle-même
//   (`rangerGrilleTailles`). `apprendre` range la grille que la page aurait reçue — sans elle, rien n'est jugé avant le départ.
const apprendre = async (f, cat, rep) => { if (rep && rep.status === 200) await f.ctx.rangerGrilleTailles(cat, rep.body); };
const verifier = (f, ids, extra = {}) => f.ctx.verifierRepub({ cmd: 'verifierRepub', uid: '111', ids, ...extra }).catch((e) => ({ erreur: String(e && e.message) }));
const paire = (r, id) => (r && Array.isArray(r.paires) ? r.paires.find((p) => p.id === id) : null) || {};
const gestes = (f) => f.j.vinted.filter((x) => x.methode !== 'GET' && GESTE.test(x.chemin));

async function auditer() {
  if (true) {
    const f0 = faireFond({ src: SRC, connecte: '111' });
    if (typeof f0.ctx.verifierRepub !== 'function') { dit(false, 'V0 — l’extension sait vérifier avant de lancer (verifierRepub)'); return fin(); }
  }
  // V1
  { const f = monter({ items: { '9101': ITEM(9101) } }); const r = await verifier(f, ['9101']);
    dit(r.accepte && paire(r, '9101').etat === 'ok' && !gestes(f).length, 'V1 — annonce complète : « ok », et AUCUN geste chez Vinted (que des lectures)', JSON.stringify(r).slice(0, 300) + ' gestes=' + gestes(f).length); }
  // V2
  { const it = ITEM(9102, { item_attributes: [{ code: 'size', ids: [790] }, { code: 'condition', ids: [2] }] });
    const f = monter({ items: { '9102': it } }); await apprendre(f, 2050, { status: 200, body: GRILLE([[791, '42'], [792, '43']]) }); const r = await verifier(f, ['9102']); const p = paire(r, '9102');
    // <copie-pure-regle> 30 déc. : aucune grille gardée par VRM ne change la taille ; elle repart telle que Vinted l'a rendue.
    dit(p.etat === 'ok' && !(p.corrections || []).some((c) => c.champ === 'size') && !gestes(f).length, 'V2 — taille absente de la grille gardée : rien « corrigé » par VRM, « ok », rien envoyé', JSON.stringify(p));
    const r2 = await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9102', prix: 60, titre: 'Basket test', viaBrouillon: true, differer: true, confirme: true }).catch((e) => ({ erreur: String(e) }));
    const b = f.j.vinted.filter((x) => /drafts\/?$/.test(x.chemin)).map((x) => { try { return JSON.parse(x.corps).draft; } catch (_) { return null; } })[0];
    const sz = b && (b.item_attributes || []).find((a) => a.code === 'size');
    dit(sz && sz.ids[0] === 790 && f.j.vinted.filter((x) => /drafts\/?$/.test(x.chemin)).length === 1, 'V2b — au départ, le brouillon porte la taille LUE (790) telle quelle : un seul brouillon, aucun secours', JSON.stringify({ sz, e: r2.etape, r: r2.raison })); }
  // V3
  { const it = ITEM(9103, { item_attributes: [{ code: 'size', ids: [790] }, { code: 'condition', ids: [2] }] });
    const f = monter({ items: { '9103': it }, grille: () => ({ status: 200, body: GRILLE([[801, '44'], [802, '45']]) }) });
    await apprendre(f, 2050, { status: 200, body: GRILLE([[801, '44'], [802, '45']]) });
    const r = await verifier(f, ['9103']); const p = paire(r, '9103');
    const opts = p.question && Array.isArray(p.question.options) ? p.question.options.map((o) => String(o[0])) : [];
    void opts; dit(p.etat !== 'a-corriger' && !p.question && !(p.manque || []).length, 'V3 — taille introuvable dans la grille : la vérification ne bloque plus (copie pure), aucune question de VRM', JSON.stringify(p));
    const r2 = await verifier(f, ['9103'], { reponses: { '9103': { size: '802' } } }); const p2 = paire(r2, '9103');
    dit(p2.etat === 'ok' || p2.etat === 'corrige', 'V3b — SA réponse (45) revient avec SA paire : plus rien à corriger', JSON.stringify(p2));
    const r3 = await verifier(f, ['9103'], { reponses: { '9103': { size: '999' } } });
    const p3 = paire(r3, '9103'); dit(p3.etat !== 'a-corriger' && !(p3.corrections || []).some((c) => c.champ === 'size') && !(p3.reponses || []).includes('size'), 'V3c — une réponse qui n’est pas une valeur de Vinted n’est jamais posée (et rien ne bloque)', JSON.stringify(p3)); }
  // V4 — 29 déc. : la catégorie refusée n'est plus LUE avant (aucune page) ; elle est prouvée au brouillon, puis retenue.
  for (const chemin of ['requetes', 'formulaire']) { const C = chemin === 'requetes' ? ' [requêtes de la page, défaut]' : ' [formulaire, en réserve]'; const REFUS_CAT = { status: 422, body: { code: 99, message: 'Erreurs trouvées', errors: [{ field: 'category', value: 'refus de test' }] } };
    const f = monter({ items: { '9104': ITEM(9104, { catalog_id: 3333 }), '9106': ITEM(9106, { catalog_id: 3333 }), '9107': ITEM(9107) },
      chemin, brouillon: (d) => (d && Number(d.catalog_id) === 3333 ? REFUS_CAT : { status: 200, body: { draft: { id: 88001 } } }) });
    const r1 = await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9104', prix: 60, titre: 'Basket test', viaBrouillon: true, differer: true, confirme: true }).catch((e) => ({ erreur: String(e) }));
    const ch = f.j.vinted.map((x) => x.chemin);
    const iB = ch.findIndex((c) => /item_upload\/drafts\/?$/.test(c));
    const supp = f.j.vinted.filter((x) => /\/items\/\d+\/delete$|\/item_upload\/drafts\/\d+$/.test(x.chemin) || x.methode === 'DELETE');
    const vb = ((f.lignes['coffre_111_9104'] || {}).versBrouillon) || {};
    const raison = String((r1 && r1.raison) || '');
    dit(r1 && r1.etape === 'echec' && iB >= 0 && !supp.length && !ch.some((c) => /completion$/.test(c))
      && vb.etapes && vb.etapes.coffre && vb.intacte === true && /brouillon-refuse-422/.test(String(vb.cause || ''))
      && /la catégorie/.test(raison) && /Vinted refuse cette catégorie/.test(raison) && /« Modifier »/.test(raison) && /rien n'a été supprimé/i.test(raison),
      'V4a — au départ, le brouillon refusé (422 sur la catégorie) arrête l’article : SA raison, SON geste, coffre → brouillon, rien supprimé' + C,
      JSON.stringify({ etape: r1 && r1.etape, raison: raison.slice(0, 260), iB, supp: supp.length, vb: { etapes: vb.etapes, intacte: vb.intacte, cause: vb.cause } }));
    const avant = f.j.vinted.length, ongl0 = (f.j.ongletsCrees || []).length, nav0 = (f.j.navigations || []).length;
    const r = await verifier(f, ['9104', '9106', '9107']); const p = paire(r, '9104'), p6 = paire(r, '9106'), p7 = paire(r, '9107');
    const neufs = f.j.vinted.slice(avant);
    const sansPage = !neufs.some((x) => x.methode !== 'GET') && (f.j.ongletsCrees || []).length === ongl0 && (f.j.navigations || []).length === nav0;
    const demandee = (x) => x.etat === 'a-corriger' && /catégorie/.test((x.manque || []).join(' ')) && x.question && x.question.champ === 'catalog_id';
    dit(demandee(p) && sansPage, 'V4b — le refus est retenu : le contrôle suivant de CETTE annonce dit « à corriger », la catégorie demandée, sans geste ni page' + C, JSON.stringify({ p, neufs: neufs.filter((x) => x.methode !== 'GET').map((x) => x.chemin), onglets: (f.j.ongletsCrees || []).length - ongl0, nav: (f.j.navigations || []).length - nav0 }));
    dit(demandee(p6), 'V4c — une autre annonce de la même catégorie (refusée il y a peu) est retenue AVANT le départ' + C, JSON.stringify(p6));
    dit(p7.etat === 'ok', 'V4d — une annonce d’une autre catégorie reste « ok » (le refus ne déborde pas)' + C, JSON.stringify(p7)); }
  // V5
  { const f = monter({ items: { '9105': 404 } }); const r = await verifier(f, ['9105']);
    dit(paire(r, '9105').etat === 'absente' && !gestes(f).length, 'V5 — Vinted ne connaît plus l’annonce (404) : « absente », elle ne partira pas', JSON.stringify(paire(r, '9105'))); }
  // V6
  { const ids = ['9201', '9202', '9203', '9204', '9205', '9206'];
    const items = Object.fromEntries(ids.map((id) => [id, ITEM(id)]));
    const f = monter({ items, lectures: 12 });   // 12 lues dans l'heure ; 6 à republier : 20 − 12 − 6 = 2 vérifiées au plus
    const r = await verifier(f, ids, { total: 6 });
    const lus = f.j.vinted.filter((x) => x.methode === 'GET' && /item_upload\/items\/\d+$/.test(x.chemin)).length;
    const pas = (r.paires || []).filter((p) => p.etat === 'pas-verifie').length;
// 27 déc. (Julien : « Fais attention aux plafonds inutiles ») : la vérification qu'IL lance lit chaque annonce ; et les lectures du départ passent
    //   TOUJOURS ensuite (un geste sur son clic n'est jamais refusé par le budget de fond) — c'est ce que la réserve d'avant protégeait.
    const dep = []; for (let i = 0; i < 6; i++) dep.push(await f.ctx.gardeLecture('111', { vinted_user_id: '111', domain: 'www.vinted.fr' }, 'clic'));
    dit(lus === 6 && pas === 0 && dep.every((x) => x === null), 'V6 — 12 lectures déjà faites : les 6 annonces demandées sont vérifiées, et les 6 lectures du départ passent encore', `lus=${lus} pas=${pas} départ=${dep.filter((x) => x === null).length}`); }
  // V7
  { const f = monter({ items: { '9101': ITEM(9101) }, connecte: '222' }); const r = await verifier(f, ['9101']);
    dit(r.accepte === false && !f.j.vinted.length, 'V7 — l’onglet est sur un autre compte : rien n’est lu, c’est dit', JSON.stringify(r)); }
  // V8 — la règle de l'atelier
  { const R = await import(REGLE + '?t=' + Date.now());
    const v = { a: { id: 'a', etat: 'ok' }, b: { id: 'b', etat: 'a-corriger', rep: { size: '802' } }, c: { id: 'c', etat: 'pas-verifie' }, d: { id: 'd', etat: 'absente' } };
    const lp = R.lancerPermis(['a', 'b', 'c'], v, false);
    dit(lp.ok === false && lp.raison === 'a-corriger' && lp.n === 1, 'V8a — Lancer reste fermé tant qu’une annonce est « à corriger »', JSON.stringify(lp));
    dit(R.lancerPermis(['a', 'c'], v, false).ok === true, 'V8b — « pas vérifiée » ne bloque pas (vérifiée au départ, comme avant)');
    dit(R.lancerPermis(['a'], v, true).ok === false, 'V8c — pendant la vérification, Lancer est fermé');
    dit(R.partiraPas(v, 'd') === true && R.partiraPas(v, 'a') === false, 'V8d — une annonce « absente » ne part jamais');
    dit(JSON.stringify(R.reponsesDe(v, 'b')) === '{"size":"802"}' && R.reponsesDe(v, 'a') === undefined, 'V8e — une réponse ne voyage qu’avec SA paire');
    const rs = R.resumeVerif(['a', 'b', 'c', 'd'], v);
    dit(rs.ok === 1 && rs.aCorriger === 1 && rs.pasVerifie === 1 && rs.absente === 1 && rs.verifiees === 3, 'V8f — le récapitulatif compte chaque état une fois', JSON.stringify(rs)); }
  // V9 — l'atelier branche la règle (Lancer, départ, réponses)
  { const s = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Republier.jsx'), 'utf8');
    dit(/disabled=\{!ok \|\| !aFaire\.length \|\| !lp\.ok\}/.test(s) && /partiraPas\(verif, a\.id\)/.test(s) && /reponsesDe\(verif, suiv\.id\)/.test(s), 'V9 — l’atelier : Lancer suit la règle, une absente est sautée, SA réponse part avec SA paire'); }
  fin();
}
function fin() { console.log(`\n${ko ? '❌' : '✅'} audit-repub-verifier : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0); }

const MUTATIONS = [
  ['taille non corrigée', 'bg', "if (t.id) { it.item_attributes = [...attrs.filter((x) => x && x.code !== 'size'), { code: 'size', ids: [t.id] }]; noterDiag('avant_taille_corrigee'); }", "if (false) {}"],
  ['catégorie refusée ignorée', 'bg', "if (catRefusee && !(rep && rep.catalog_id))", 'if (false)'],
  ['refus de catégorie pas retenu', 'bg', "if (f === 'catalog_id' || f === 'category' || f === 'catalog' ||", "if (f === 'catalog_id' ||"],
  ['refus d’une catégorie oublié', 'bg', "return Object.values(m).some((e) => e && Number(e.cat) === cat", "return Object.values(m).some((e) => false && e && Number(e.cat) === cat"],
  ['raison du 422 avalée', 'bg', "  if (!rb.ok) {\n    noterDiag(`repub_req_brouillon_refuse_${rb.status}`);", "  if (false) {\n    noterDiag(`repub_req_brouillon_refuse_${rb.status}`);"],
  ['geste de la catégorie absent', 'bg', "if (!tailleRefusee(rc) && codesDuRefus(rc).includes('catalog_id')) return TEXTE_CATEGORIE_REFUSEE;", ''],
  ['formulaire : refus du brouillon pas retenu', 'bg', "      await retenirRefus('r' + id, { ...(d && typeof d === 'object' ? d : {}), catalog_id:", "      if (false) await retenirRefus('r' + id, { ...(d && typeof d === 'object' ? d : {}), catalog_id:"],
  ['formulaire : geste de la catégorie avalé', 'bg', "${gesteRefus({ status: rb.status, json: rb.json }, null)}", ''],
  ['supprimée avant le brouillon', 'bg', "  const rb = await vintedPageRepub(acc, '/api/v2/item_upload/drafts', corpsBV,", "  await vintedPageRepub(acc, `/api/v2/items/${id}/delete`, null, { timeoutMs: 60000 });\n  const rb = await vintedPageRepub(acc, '/api/v2/item_upload/drafts', corpsBV,"],
  ['absente prise pour ok', 'bg', "if (appris && (appris.status === 404 || appris.status === 410)) { paires.push({ id, etat: 'absente'", "if (false) { paires.push({ id, etat: 'absente'"],
  ['lectures du départ refusées', 'bg', "clic: { cle: 'cli', max: Infinity }", "clic: { cle: 'cli', max: 0 }"],
  ['manque jamais bloquant', 'bg', "const etat = manque.length ? 'a-corriger' : corrections.length ? 'corrige' : 'ok';", "const etat = corrections.length ? 'corrige' : 'ok';"],
  ['Lancer ouvert malgré « à corriger »', 'regle', 'if (r.bloque) return', 'if (false) return'],
  ['réponse d’une autre paire', 'regle', "const p = verif && verif[str(id)];\n  const r = p && p.rep", "const p = verif && Object.values(verif).find((x) => x && x.rep);\n  const r = p && p.rep"],
];
const lancer = (args) => { try { cp.execFileSync(process.execPath, [__filename, ...args], { stdio: 'pipe', env: { ...process.env, SILENCE: '1' }, maxBuffer: 1 << 26 }); return 'vert'; } catch (e) { return 'rouge'; } };
function prouver() {
  const res = [];
  { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verif-avant-'));
    try { fs.writeFileSync(path.join(dir, 'bg.js'), cp.execSync('git show origin/main:vinted-sync-extension/background.js', { cwd: RACINE, maxBuffer: 1 << 28 })); res.push(['origin/main (avant)', lancer(['--src', path.join(dir, 'bg.js')])]); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); } }
  for (const [nom, f, de, vers] of MUTATIONS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verif-mut-'));
    try {
      const src = f === 'bg' ? SRC : REGLE; const s0 = fs.readFileSync(src, 'utf8');
      if (!s0.includes(de)) { res.push([nom, 'motif absent']); continue; }
      const p = path.join(dir, f === 'bg' ? 'bg.js' : 'repubVerif.mjs'); fs.writeFileSync(p, s0.replace(de, vers));
      res.push([nom, lancer([f === 'bg' ? '--src' : '--regle', p])]);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  let bon = true; for (const [n, r] of res) { if (r !== 'rouge') bon = false; console.log(`${r === 'rouge' ? '✅' : '❌'} --prouve · ${n} : ${r}`); }
  console.log(bon ? `✅ --prouve : ${res.length}/${res.length} rouges` : '❌ --prouve : une version affaiblie passe encore');
  process.exit(bon ? 0 : 1);
}
if (process.argv.includes('--prouve')) prouver(); else auditer();
